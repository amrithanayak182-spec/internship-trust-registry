import { Router } from 'express';
import { ReportStatus, ReviewModerationStatus, VerificationStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

const router = Router();

router.get('/public', async (_req, res, next) => {
  try {
    const [
      totalEmployers,
      verifiedEmployers,
      warningEmployers,
      verifiedIncidents,
      reportsUnderReview,
      totalApprovedReviews,
      categoryDistribution,
      featuredVerifiedEmployers,
      recentVerifiedWarnings,
    ] = await Promise.all([
      prisma.employer.count(),
      prisma.employer.count({
        where: { verificationStatus: VerificationStatus.VERIFIED_EMPLOYER },
      }),
      prisma.employer.count({
        where: {
          verificationStatus: {
            in: [VerificationStatus.CAUTION_ADVISORY, VerificationStatus.HIGH_RISK_WARNING],
          },
        },
      }),
      prisma.scamReport.count({
        where: { status: ReportStatus.VERIFIED_INCIDENT },
      }),
      prisma.scamReport.count({
        where: { status: { in: [ReportStatus.SUBMITTED, ReportStatus.UNDER_REVIEW] } },
      }),
      prisma.employerReview.count({
        where: { moderationStatus: ReviewModerationStatus.APPROVED },
      }),
      prisma.scamReport.groupBy({
        by: ['scamCategory'],
        where: { status: ReportStatus.VERIFIED_INCIDENT },
        _count: { id: true },
      }),
      prisma.employer.findMany({
        where: { verificationStatus: VerificationStatus.VERIFIED_EMPLOYER },
        orderBy: { trustScore: 'desc' },
        take: 4,
        select: {
          id: true,
          name: true,
          slug: true,
          industry: true,
          headquarters: true,
          verificationStatus: true,
          trustScore: true,
          averageRating: true,
          verifiedReviewsCount: true,
          verifiedIncidentsCount: true,
        },
      }),
      prisma.scamReport.findMany({
        where: { status: ReportStatus.VERIFIED_INCIDENT },
        orderBy: { reviewedAt: 'desc' },
        take: 4,
        select: {
          id: true,
          referenceCode: true,
          scamCategory: true,
          title: true,
          roleOffered: true,
          platformFound: true,
          severityScore: true,
          reviewedAt: true,
          moderatorNotes: true,
          employer: {
            select: {
              id: true,
              name: true,
              slug: true,
              verificationStatus: true,
              trustScore: true,
            },
          },
        },
      }),
    ]);

    res.json({
      metrics: {
        totalEmployers,
        verifiedEmployers,
        warningEmployers,
        verifiedIncidents,
        reportsUnderReview,
        totalApprovedReviews,
      },
      categoryDistribution: categoryDistribution.map((c) => ({
        category: c.scamCategory,
        count: c._count.id,
      })),
      featuredVerifiedEmployers,
      recentVerifiedWarnings,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
