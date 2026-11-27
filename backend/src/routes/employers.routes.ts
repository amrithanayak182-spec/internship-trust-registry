import { Router } from 'express';
import {
  AuditActionType,
  Prisma,
  ReportStatus,
  ReviewModerationStatus,
  VerificationStatus,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { recalculateEmployerTrust, slugifyCompanyName } from '../utils/trustScore';
import { createEmployerSchema, updateEmployerAdminSchema } from '../utils/validators';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const industry = typeof req.query.industry === 'string' ? req.query.industry.trim() : '';
    const verificationStatus =
      typeof req.query.verificationStatus === 'string'
        ? req.query.verificationStatus.trim()
        : '';
    const hasVerifiedIncidents = req.query.hasVerifiedIncidents === 'true';
    const minTrustScore =
      req.query.minTrustScore !== undefined && req.query.minTrustScore !== ''
        ? Number(req.query.minTrustScore)
        : undefined;
    const maxTrustScore =
      req.query.maxTrustScore !== undefined && req.query.maxTrustScore !== ''
        ? Number(req.query.maxTrustScore)
        : undefined;
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'trust_desc';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const where: Prisma.EmployerWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { domain: { contains: q, mode: 'insensitive' } },
        { industry: { contains: q, mode: 'insensitive' } },
        { headquarters: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (industry && industry !== 'ALL') {
      where.industry = { equals: industry, mode: 'insensitive' };
    }

    if (
      verificationStatus &&
      verificationStatus !== 'ALL' &&
      Object.values(VerificationStatus).includes(verificationStatus as VerificationStatus)
    ) {
      where.verificationStatus = verificationStatus as VerificationStatus;
    }

    if (hasVerifiedIncidents) {
      where.verifiedIncidentsCount = { gt: 0 };
    }

    if (minTrustScore !== undefined || maxTrustScore !== undefined) {
      where.trustScore = {
        ...(minTrustScore !== undefined && !Number.isNaN(minTrustScore)
          ? { gte: minTrustScore }
          : {}),
        ...(maxTrustScore !== undefined && !Number.isNaN(maxTrustScore)
          ? { lte: maxTrustScore }
          : {}),
      };
    }

    let orderBy: Prisma.EmployerOrderByWithRelationInput = { trustScore: 'desc' };
    if (sortBy === 'trust_asc') orderBy = { trustScore: 'asc' };
    else if (sortBy === 'reviews_desc') orderBy = { verifiedReviewsCount: 'desc' };
    else if (sortBy === 'incidents_desc') orderBy = { verifiedIncidentsCount: 'desc' };
    else if (sortBy === 'newest') orderBy = { createdAt: 'desc' };

    const [items, total, industriesRaw] = await Promise.all([
      prisma.employer.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          domain: true,
          website: true,
          industry: true,
          headquarters: true,
          companySize: true,
          description: true,
          verificationStatus: true,
          verifiedAt: true,
          trustScore: true,
          verifiedReviewsCount: true,
          averageRating: true,
          verifiedIncidentsCount: true,
          unverifiedReportsCount: true,
          underReviewReportsCount: true,
          rejectedReportsCount: true,
          updatedAt: true,
        },
      }),
      prisma.employer.count({ where }),
      prisma.employer.findMany({
        select: { industry: true },
        distinct: ['industry'],
        orderBy: { industry: 'asc' },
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
      facets: {
        industries: industriesRaw.map((i) => i.industry),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const idOrSlug = String(req.params.idOrSlug);
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

    const employer = await prisma.employer.findFirst({
      where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
      include: {
        reviews: {
          where: { moderationStatus: ReviewModerationStatus.APPROVED },
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: { id: true, fullName: true, university: true, graduationYear: true },
            },
          },
        },
        reports: {
          where: { status: { not: ReportStatus.REJECTED } },
          orderBy: { createdAt: 'desc' },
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
            isAnonymousPublic: true,
            severityScore: true,
            moderatorNotes: true,
            reviewedAt: true,
            createdAt: true,
            reporter: {
              select: { id: true, fullName: true, university: true },
            },
            _count: {
              select: { evidence: true },
            },
          },
        },
      },
    });

    if (!employer) {
      throw new AppError('Employer not found.', 404);
    }

    type EmployerReportItem = (typeof employer)['reports'][number];
    const formatReportForPublic = (r: EmployerReportItem) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      scamCategory: r.scamCategory,
      status: r.status,
      title: r.title,
      roleOffered: r.roleOffered,
      platformFound: r.platformFound,
      incidentDate: r.incidentDate,
      financialLossAmount: r.financialLossAmount,
      currency: r.currency,
      description: r.description,
      redFlags: r.redFlags,
      severityScore: r.severityScore,
      moderatorNotes: r.moderatorNotes,
      reviewedAt: r.reviewedAt,
      createdAt: r.createdAt,
      evidenceCount: r._count.evidence,
      reporterLabel: r.isAnonymousPublic
        ? 'Verified Student Reporter (Anonymous)'
        : `${r.reporter.fullName}${r.reporter.university ? ` • ${r.reporter.university}` : ''}`,
    });

    const verifiedIncidents = employer.reports
      .filter((r) => r.status === ReportStatus.VERIFIED_INCIDENT)
      .map(formatReportForPublic);

    const pendingAllegations = employer.reports
      .filter(
        (r) => r.status === ReportStatus.SUBMITTED || r.status === ReportStatus.UNDER_REVIEW
      )
      .map(formatReportForPublic);

    // Aggregate red flags across verified incidents separately from pending allegations
    const categoryStatsMap = new Map<string, number>();
    for (const r of verifiedIncidents) {
      categoryStatsMap.set(r.scamCategory, (categoryStatsMap.get(r.scamCategory) || 0) + 1);
    }

    const { reports: _omitted, ...employerBase } = employer;

    res.json({
      employer: employerBase,
      verifiedIncidents,
      pendingAllegations,
      verifiedCategoryBreakdown: Array.from(categoryStatsMap.entries()).map(
        ([category, count]) => ({ category, count })
      ),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = createEmployerSchema.parse(req.body);
    const baseSlug = slugifyCompanyName(data.name) || 'employer';
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.employer.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const created = await prisma.$transaction(async (tx) => {
      const emp = await tx.employer.create({
        data: {
          name: data.name,
          slug,
          domain: data.domain || null,
          website: data.website || null,
          industry: data.industry,
          headquarters: data.headquarters || null,
          companySize: data.companySize || null,
          registrationNumber: data.registrationNumber || null,
          description: data.description,
          verificationStatus: VerificationStatus.UNVERIFIED,
          createdById: req.user!.id,
        },
      });

      const updated = await recalculateEmployerTrust(emp.id, tx);

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          actionType: AuditActionType.EMPLOYER_CREATED,
          entityType: 'EMPLOYER',
          entityId: emp.id,
          summary: `Employer "${emp.name}" registered as UNVERIFIED by ${req.user!.email}`,
        },
      });

      return updated;
    });

    res.status(201).json({ employer: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const data = updateEmployerAdminSchema.parse(req.body);

    const existing = await prisma.employer.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employer not found.', 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextStatus = data.verificationStatus ?? existing.verificationStatus;
      const statusChanged =
        data.verificationStatus !== undefined &&
        data.verificationStatus !== existing.verificationStatus;

      await tx.employer.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.domain !== undefined ? { domain: data.domain || null } : {}),
          ...(data.website !== undefined ? { website: data.website || null } : {}),
          ...(data.industry !== undefined ? { industry: data.industry } : {}),
          ...(data.headquarters !== undefined ? { headquarters: data.headquarters || null } : {}),
          ...(data.companySize !== undefined ? { companySize: data.companySize || null } : {}),
          ...(data.registrationNumber !== undefined
            ? { registrationNumber: data.registrationNumber || null }
            : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.verificationNotes !== undefined
            ? { verificationNotes: data.verificationNotes || null }
            : {}),
          verificationStatus: nextStatus,
          verifiedAt:
            nextStatus === VerificationStatus.VERIFIED_EMPLOYER
              ? existing.verifiedAt ?? new Date()
              : existing.verifiedAt,
        },
      });

      const recalculated = await recalculateEmployerTrust(id, tx);

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          actionType: statusChanged
            ? AuditActionType.EMPLOYER_VERIFICATION_CHANGED
            : AuditActionType.TRUST_SCORE_RECALCULATED,
          entityType: 'EMPLOYER',
          entityId: id,
          summary: statusChanged
            ? `Employer "${existing.name}" verification status changed from ${existing.verificationStatus} to ${nextStatus}`
            : `Employer "${existing.name}" details updated by admin`,
          metadata: {
            previousStatus: existing.verificationStatus,
            newStatus: nextStatus,
            verificationNotes: data.verificationNotes ?? null,
          },
        },
      });

      return recalculated;
    });

    res.json({ employer: updated });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/recalculate-trust',
  authenticate,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const employer = await recalculateEmployerTrust(id);
      await prisma.auditLog.create({
        data: {
          actorId: req.user!.id,
          actionType: AuditActionType.TRUST_SCORE_RECALCULATED,
          entityType: 'EMPLOYER',
          entityId: id,
          summary: `Manual trust score recalculation for "${employer.name}" (Score: ${employer.trustScore})`,
        },
      });
      res.json({ employer });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
