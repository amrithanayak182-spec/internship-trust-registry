import { Router } from 'express';
import {
  AuditActionType,
  Prisma,
  ReportStatus,
  ReviewModerationStatus,
  ScamCategory,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { recalculateEmployerTrust } from '../utils/trustScore';
import { moderateReportStatusSchema, moderateReviewSchema } from '../utils/validators';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalEmployers,
      verifiedEmployers,
      cautionEmployers,
      highRiskEmployers,
      totalReports,
      submittedCount,
      underReviewCount,
      verifiedIncidentCount,
      rejectedCount,
      totalReviews,
      categoryGroups,
      platformGroups,
      recentReports,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.employer.count(),
      prisma.employer.count({ where: { verificationStatus: 'VERIFIED_EMPLOYER' } }),
      prisma.employer.count({ where: { verificationStatus: 'CAUTION_ADVISORY' } }),
      prisma.employer.count({ where: { verificationStatus: 'HIGH_RISK_WARNING' } }),
      prisma.scamReport.count(),
      prisma.scamReport.count({ where: { status: ReportStatus.SUBMITTED } }),
      prisma.scamReport.count({ where: { status: ReportStatus.UNDER_REVIEW } }),
      prisma.scamReport.count({ where: { status: ReportStatus.VERIFIED_INCIDENT } }),
      prisma.scamReport.count({ where: { status: ReportStatus.REJECTED } }),
      prisma.employerReview.count(),
      prisma.scamReport.groupBy({
        by: ['scamCategory'],
        _count: { id: true },
      }),
      prisma.scamReport.groupBy({
        by: ['platformFound'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 6,
      }),
      prisma.scamReport.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: { createdAt: true, status: true },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      }),
    ]);

    // Build monthly trend buckets over recent months
    const monthBuckets = new Map<
      string,
      { month: string; total: number; verified: number; pending: number }
    >();
    for (const r of recentReports) {
      const d = new Date(r.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const entry = monthBuckets.get(key) || {
        month: label,
        total: 0,
        verified: 0,
        pending: 0,
      };
      entry.total += 1;
      if (r.status === ReportStatus.VERIFIED_INCIDENT) entry.verified += 1;
      if (r.status === ReportStatus.SUBMITTED || r.status === ReportStatus.UNDER_REVIEW) {
        entry.pending += 1;
      }
      monthBuckets.set(key, entry);
    }

    const monthlyTrends = Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);

    res.json({
      kpis: {
        totalEmployers,
        verifiedEmployers,
        cautionEmployers,
        highRiskEmployers,
        totalReports,
        submittedCount,
        underReviewCount,
        verifiedIncidentCount,
        rejectedCount,
        totalReviews,
      },
      statusDistribution: [
        { status: 'SUBMITTED', label: 'Unverified Allegations', count: submittedCount },
        { status: 'UNDER_REVIEW', label: 'Under Review', count: underReviewCount },
        { status: 'VERIFIED_INCIDENT', label: 'Verified Incidents', count: verifiedIncidentCount },
        { status: 'REJECTED', label: 'Rejected Reports', count: rejectedCount },
      ],
      categoryBreakdown: categoryGroups.map((g) => ({
        category: g.scamCategory,
        count: g._count.id,
      })),
      platformBreakdown: platformGroups.map((p) => ({
        platform: p.platformFound,
        count: p._count.id,
      })),
      monthlyTrends,
      recentAuditLogs,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reports', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const scamCategory =
      typeof req.query.scamCategory === 'string' ? req.query.scamCategory.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const skip = (page - 1) * limit;

    const where: Prisma.ScamReportWhereInput = {};
    if (status && status !== 'ALL' && Object.values(ReportStatus).includes(status as ReportStatus)) {
      where.status = status as ReportStatus;
    }
    if (
      scamCategory &&
      scamCategory !== 'ALL' &&
      Object.values(ScamCategory).includes(scamCategory as ScamCategory)
    ) {
      where.scamCategory = scamCategory as ScamCategory;
    }
    if (q) {
      where.OR = [
        { referenceCode: { contains: q, mode: 'insensitive' } },
        { title: { contains: q, mode: 'insensitive' } },
        { employer: { name: { contains: q, mode: 'insensitive' } } },
        { reporter: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.scamReport.findMany({
        where,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: {
          employer: {
            select: {
              id: true,
              name: true,
              slug: true,
              domain: true,
              verificationStatus: true,
              trustScore: true,
            },
          },
          reporter: {
            select: { id: true, fullName: true, email: true, university: true },
          },
          moderator: {
            select: { id: true, fullName: true, email: true },
          },
          evidence: true,
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: {
              changedBy: { select: { id: true, fullName: true, role: true } },
            },
          },
        },
      }),
      prisma.scamReport.count({ where }),
    ]);

    res.json({
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/reports/:id/status', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const data = moderateReportStatusSchema.parse(req.body);

    const existing = await prisma.scamReport.findUnique({
      where: { id },
      include: { employer: true },
    });

    if (!existing) {
      throw new AppError('Report not found.', 404);
    }

    if (data.status === ReportStatus.REJECTED && !data.rejectionReason) {
      throw new AppError('Please provide a rejection reason when rejecting a report.', 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedReport = await tx.scamReport.update({
        where: { id },
        data: {
          status: data.status,
          severityScore: data.severityScore ?? existing.severityScore,
          moderatorId: req.user!.id,
          moderatorNotes: data.moderatorNotes,
          rejectionReason:
            data.status === ReportStatus.REJECTED ? data.rejectionReason || data.moderatorNotes : null,
          reviewedAt: new Date(),
        },
        include: {
          employer: true,
          evidence: true,
          statusHistory: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      await tx.reportStatusHistory.create({
        data: {
          reportId: id,
          changedById: req.user!.id,
          fromStatus: existing.status,
          toStatus: data.status,
          note: data.moderatorNotes,
        },
      });

      if (data.employerVerificationStatus) {
        await tx.employer.update({
          where: { id: existing.employerId },
          data: {
            verificationStatus: data.employerVerificationStatus,
            verificationNotes: `Updated during moderation of ${existing.referenceCode}: ${data.moderatorNotes}`,
          },
        });
      }

      const updatedEmployer = await recalculateEmployerTrust(existing.employerId, tx);

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          actionType: AuditActionType.REPORT_STATUS_CHANGED,
          entityType: 'SCAM_REPORT',
          entityId: id,
          summary: `Report ${existing.referenceCode} transitioned ${existing.status} -> ${data.status} for "${existing.employer.name}"`,
          metadata: {
            previousStatus: existing.status,
            newStatus: data.status,
            severityScore: data.severityScore ?? existing.severityScore,
            newEmployerTrustScore: updatedEmployer.trustScore,
          },
        },
      });

      return { report: updatedReport, employer: updatedEmployer };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/employers', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const where: Prisma.EmployerWhereInput = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { domain: { contains: q, mode: 'insensitive' } },
            { industry: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    const items = await prisma.employer.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const where: Prisma.EmployerReviewWhereInput =
      status &&
      status !== 'ALL' &&
      Object.values(ReviewModerationStatus).includes(status as ReviewModerationStatus)
        ? { moderationStatus: status as ReviewModerationStatus }
        : {};

    const items = await prisma.employerReview.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        employer: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, fullName: true, email: true, university: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id/moderate', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const data = moderateReviewSchema.parse(req.body);

    const existing = await prisma.employerReview.findUnique({
      where: { id },
      include: { employer: { select: { name: true } } },
    });
    if (!existing) {
      throw new AppError('Review not found.', 404);
    }

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.employerReview.update({
        where: { id },
        data: {
          moderationStatus: data.moderationStatus,
          moderationNote: data.moderationNote ?? null,
        },
      });

      const employer = await recalculateEmployerTrust(existing.employerId, tx);

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          actionType: AuditActionType.REVIEW_MODERATED,
          entityType: 'EMPLOYER_REVIEW',
          entityId: id,
          summary: `Review "${existing.title}" for "${existing.employer.name}" set to ${data.moderationStatus}`,
        },
      });

      return { review, employer };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      }),
      prisma.auditLog.count(),
    ]);

    res.json({
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
