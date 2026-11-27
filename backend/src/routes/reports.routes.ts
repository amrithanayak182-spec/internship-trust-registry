import { Router } from 'express';
import crypto from 'crypto';
import { AuditActionType, Prisma, ReportStatus, ScamCategory } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, optionalAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { evidenceUpload } from '../middleware/upload';
import { recalculateEmployerTrust } from '../utils/trustScore';
import { createReportSchema, updateReportDraftSchema } from '../utils/validators';

const router = Router();

function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RPT-${year}-${suffix}`;
}

// Public feed of ONLY moderator-verified scam warnings
router.get('/public-warnings', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const scamCategory =
      typeof req.query.scamCategory === 'string' ? req.query.scamCategory.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.ScamReportWhereInput = {
      status: ReportStatus.VERIFIED_INCIDENT,
    };

    if (
      scamCategory &&
      scamCategory !== 'ALL' &&
      Object.values(ScamCategory).includes(scamCategory as ScamCategory)
    ) {
      where.scamCategory = scamCategory as ScamCategory;
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { roleOffered: { contains: q, mode: 'insensitive' } },
        { referenceCode: { contains: q, mode: 'insensitive' } },
        { employer: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [items, total, categoryStats] = await Promise.all([
      prisma.scamReport.findMany({
        where,
        orderBy: [{ reviewedAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        select: {
          id: true,
          referenceCode: true,
          scamCategory: true,
          status: true,
          title: true,
          roleOffered: true,
          platformFound: true,
          incidentDate: true,
          financialLossAmount: true,
          currency: true,
          description: true,
          redFlags: true,
          severityScore: true,
          moderatorNotes: true,
          reviewedAt: true,
          createdAt: true,
          employer: {
            select: {
              id: true,
              name: true,
              slug: true,
              domain: true,
              industry: true,
              verificationStatus: true,
              trustScore: true,
            },
          },
          _count: {
            select: { evidence: true },
          },
        },
      }),
      prisma.scamReport.count({ where }),
      prisma.scamReport.groupBy({
        by: ['scamCategory'],
        where: { status: ReportStatus.VERIFIED_INCIDENT },
        _count: { id: true },
      }),
    ]);

    res.json({
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      categoryStats: categoryStats.map((c) => ({
        category: c.scamCategory,
        count: c._count.id,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated student's own reports
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const where: Prisma.ScamReportWhereInput = {
      reporterId: req.user!.id,
    };

    if (
      status &&
      status !== 'ALL' &&
      Object.values(ReportStatus).includes(status as ReportStatus)
    ) {
      where.status = status as ReportStatus;
    }

    const reports = await prisma.scamReport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        employer: {
          select: {
            id: true,
            name: true,
            slug: true,
            verificationStatus: true,
            trustScore: true,
          },
        },
        evidence: {
          orderBy: { createdAt: 'asc' },
        },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          include: {
            changedBy: {
              select: { id: true, fullName: true, role: true },
            },
          },
        },
      },
    });

    res.json({ items: reports });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const report = await prisma.scamReport.findUnique({
      where: { id },
      include: {
        employer: {
          select: {
            id: true,
            name: true,
            slug: true,
            domain: true,
            industry: true,
            verificationStatus: true,
            trustScore: true,
          },
        },
        evidence: true,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          include: {
            changedBy: {
              select: { id: true, fullName: true, role: true },
            },
          },
        },
        reporter: {
          select: { id: true, fullName: true, university: true },
        },
      },
    });

    if (!report) {
      throw new AppError('Report not found.', 404);
    }

    const isOwner = req.user && req.user.id === report.reporterId;
    const isAdmin = req.user && req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin && report.status !== ReportStatus.VERIFIED_INCIDENT) {
      throw new AppError('You do not have permission to view this unverified report.', 403);
    }

    if (!isOwner && !isAdmin && report.isAnonymousPublic) {
      res.json({
        report: {
          ...report,
          reporter: {
            id: 'anonymous',
            fullName: 'Verified Student Reporter (Anonymous)',
            university: report.reporter.university,
          },
        },
      });
      return;
    }

    res.json({ report });
  } catch (err) {
    next(err);
  }
});

// Submit a new scam report (always starts as SUBMITTED / Unverified Allegation)
router.post(
  '/',
  authenticate,
  evidenceUpload.array('evidence', 5),
  async (req, res, next) => {
    try {
      const data = createReportSchema.parse(req.body);
      const employer = await prisma.employer.findUnique({
        where: { id: data.employerId },
      });

      if (!employer) {
        throw new AppError('Selected employer does not exist.', 404);
      }

      const files = (req.files as Express.Multer.File[]) || [];
      const referenceCode = generateReferenceCode();

      const createdReport = await prisma.$transaction(async (tx) => {
        const report = await tx.scamReport.create({
          data: {
            referenceCode,
            employerId: data.employerId,
            reporterId: req.user!.id,
            scamCategory: data.scamCategory,
            status: ReportStatus.SUBMITTED,
            title: data.title,
            roleOffered: data.roleOffered,
            platformFound: data.platformFound,
            incidentDate: new Date(data.incidentDate),
            financialLossAmount: data.financialLossAmount ?? null,
            currency: data.currency,
            description: data.description,
            redFlags: data.redFlags,
            isAnonymousPublic: data.isAnonymousPublic ?? true,
          },
        });

        if (files.length > 0) {
          await tx.reportEvidence.createMany({
            data: files.map((file) => ({
              reportId: report.id,
              uploadedById: req.user!.id,
              originalFileName: file.originalname,
              storedFileName: file.filename,
              mimeType: file.mimetype,
              fileSizeBytes: file.size,
              fileUrl: `/api/evidence/${file.filename}`,
            })),
          });
        }

        await tx.reportStatusHistory.create({
          data: {
            reportId: report.id,
            changedById: req.user!.id,
            fromStatus: null,
            toStatus: ReportStatus.SUBMITTED,
            note: 'Report submitted by student as unverified allegation pending moderator review.',
          },
        });

        // Recalculates unverifiedReportsCount WITHOUT penalizing trustScore
        await recalculateEmployerTrust(data.employerId, tx);

        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            actionType: AuditActionType.REPORT_SUBMITTED,
            entityType: 'SCAM_REPORT',
            entityId: report.id,
            summary: `Report ${referenceCode} submitted against "${employer.name}" (Status: SUBMITTED - unverified allegation)`,
            metadata: {
              scamCategory: data.scamCategory,
              evidenceFilesCount: files.length,
            },
          },
        });

        return tx.scamReport.findUnique({
          where: { id: report.id },
          include: {
            employer: {
              select: { id: true, name: true, slug: true, verificationStatus: true },
            },
            evidence: true,
            statusHistory: true,
          },
        });
      });

      res.status(201).json({
        report: createdReport,
        message:
          'Report submitted successfully. It is marked as an unverified allegation until reviewed by moderators.',
      });
    } catch (err) {
      next(err);
    }
  }
);

// Upload additional evidence to an existing report
router.post(
  '/:id/evidence',
  authenticate,
  evidenceUpload.array('evidence', 5),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        throw new AppError('Please attach at least one evidence file.', 400);
      }

      const report = await prisma.scamReport.findUnique({ where: { id } });
      if (!report) {
        throw new AppError('Report not found.', 404);
      }

      const isOwner = report.reporterId === req.user!.id;
      const isAdmin = req.user!.role === 'ADMIN';
      if (!isOwner && !isAdmin) {
        throw new AppError('Not authorized to upload evidence to this report.', 403);
      }

      if (report.status === ReportStatus.REJECTED) {
        throw new AppError('Cannot upload evidence to a rejected report.', 400);
      }

      const createdEvidence = await prisma.$transaction(async (tx) => {
        const items = await Promise.all(
          files.map((file) =>
            tx.reportEvidence.create({
              data: {
                reportId: report.id,
                uploadedById: req.user!.id,
                originalFileName: file.originalname,
                storedFileName: file.filename,
                mimeType: file.mimetype,
                fileSizeBytes: file.size,
                fileUrl: `/api/evidence/${file.filename}`,
                description:
                  typeof req.body.description === 'string' ? req.body.description.trim() : null,
              },
            })
          )
        );

        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            actionType: AuditActionType.EVIDENCE_UPLOADED,
            entityType: 'SCAM_REPORT',
            entityId: report.id,
            summary: `${files.length} additional evidence file(s) uploaded to report ${report.referenceCode}`,
          },
        });

        return items;
      });

      res.status(201).json({ evidence: createdEvidence });
    } catch (err) {
      next(err);
    }
  }
);

// Author can edit report while still SUBMITTED
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const data = updateReportDraftSchema.parse(req.body);

    const existing = await prisma.scamReport.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Report not found.', 404);
    }
    if (existing.reporterId !== req.user!.id) {
      throw new AppError('Only the report author can edit this report.', 403);
    }
    if (existing.status !== ReportStatus.SUBMITTED) {
      throw new AppError('Reports can only be edited before moderator review begins.', 400);
    }

    const updated = await prisma.scamReport.update({
      where: { id },
      data: {
        ...(data.scamCategory !== undefined ? { scamCategory: data.scamCategory } : {}),
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.roleOffered !== undefined ? { roleOffered: data.roleOffered } : {}),
        ...(data.platformFound !== undefined ? { platformFound: data.platformFound } : {}),
        ...(data.incidentDate !== undefined
          ? { incidentDate: new Date(data.incidentDate) }
          : {}),
        ...(data.financialLossAmount !== undefined
          ? { financialLossAmount: data.financialLossAmount }
          : {}),
        ...(data.currency !== undefined ? { currency: data.currency } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.redFlags !== undefined ? { redFlags: data.redFlags } : {}),
        ...(data.isAnonymousPublic !== undefined
          ? { isAnonymousPublic: data.isAnonymousPublic }
          : {}),
      },
    });

    res.json({ report: updated });
  } catch (err) {
    next(err);
  }
});

// Author can withdraw report while still SUBMITTED
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.scamReport.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Report not found.', 404);
    }
    if (existing.reporterId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new AppError('Not authorized to delete this report.', 403);
    }
    if (existing.status !== ReportStatus.SUBMITTED && req.user!.role !== 'ADMIN') {
      throw new AppError('Only unreviewed reports in SUBMITTED status can be withdrawn.', 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.scamReport.delete({ where: { id } });
      await recalculateEmployerTrust(existing.employerId, tx);
    });

    res.json({ message: 'Report withdrawn successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
