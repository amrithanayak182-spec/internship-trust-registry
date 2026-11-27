import { Prisma, ReportStatus, ReviewModerationStatus, VerificationStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface TrustBreakdown {
  baseScore: number;
  verificationAdjustment: number;
  reviewAdjustment: number;
  verifiedIncidentPenalty: number;
  finalScore: number;
  verifiedIncidentsCount: number;
  unverifiedReportsCount: number;
  underReviewReportsCount: number;
  rejectedReportsCount: number;
  verifiedReviewsCount: number;
  averageRating: number;
  methodologyNote: string;
  lastCalculatedAt: string;
}

const VERIFICATION_ADJUSTMENT_MAP: Record<VerificationStatus, number> = {
  VERIFIED_EMPLOYER: 20,
  PENDING_VERIFICATION: 5,
  UNVERIFIED: 0,
  CAUTION_ADVISORY: -10,
  HIGH_RISK_WARNING: -25,
};

/**
 * Recalculates an employer's transparent trust score and counts.
 * IMPORTANT: Unverified allegations (SUBMITTED) and reports UNDER_REVIEW
 * are counted for transparency but NEVER penalize the employer's trust score.
 * Only moderator-verified incidents (VERIFIED_INCIDENT) reduce the trust score.
 */
export async function recalculateEmployerTrust(
  employerId: string,
  tx: Prisma.TransactionClient | typeof prisma = prisma
) {
  const employer = await tx.employer.findUnique({
    where: { id: employerId },
    select: { id: true, verificationStatus: true },
  });

  if (!employer) {
    throw new Error(`Employer ${employerId} not found during trust recalculation`);
  }

  const [reports, approvedReviews] = await Promise.all([
    tx.scamReport.findMany({
      where: { employerId },
      select: { status: true, severityScore: true },
    }),
    tx.employerReview.findMany({
      where: { employerId, moderationStatus: ReviewModerationStatus.APPROVED },
      select: { rating: true },
    }),
  ]);

  let verifiedIncidentsCount = 0;
  let unverifiedReportsCount = 0;
  let underReviewReportsCount = 0;
  let rejectedReportsCount = 0;
  let rawIncidentPenalty = 0;

  for (const r of reports) {
    if (r.status === ReportStatus.VERIFIED_INCIDENT) {
      verifiedIncidentsCount += 1;
      rawIncidentPenalty += (r.severityScore || 2) * 8;
    } else if (r.status === ReportStatus.SUBMITTED) {
      unverifiedReportsCount += 1;
    } else if (r.status === ReportStatus.UNDER_REVIEW) {
      underReviewReportsCount += 1;
    } else if (r.status === ReportStatus.REJECTED) {
      rejectedReportsCount += 1;
    }
  }

  const verifiedReviewsCount = approvedReviews.length;
  const averageRating =
    verifiedReviewsCount > 0
      ? Number(
          (
            approvedReviews.reduce((acc, item) => acc + item.rating, 0) /
            verifiedReviewsCount
          ).toFixed(2)
        )
      : 0;

  const baseScore = 60;
  const verificationAdjustment = VERIFICATION_ADJUSTMENT_MAP[employer.verificationStatus] ?? 0;

  // Smooth review adjustment: up to +/- 12 points scaled by confidence (saturates at 5 reviews)
  const confidenceWeight = Math.min(verifiedReviewsCount, 5) / 5;
  const reviewAdjustment =
    verifiedReviewsCount > 0
      ? Math.round((averageRating - 3) * 6 * confidenceWeight)
      : 0;

  const verifiedIncidentPenalty = Math.min(60, rawIncidentPenalty);

  const finalScore = Math.max(
    0,
    Math.min(
      100,
      Number(
        (
          baseScore +
          verificationAdjustment +
          reviewAdjustment -
          verifiedIncidentPenalty
        ).toFixed(1)
      )
    )
  );

  const trustBreakdown: TrustBreakdown = {
    baseScore,
    verificationAdjustment,
    reviewAdjustment,
    verifiedIncidentPenalty,
    finalScore,
    verifiedIncidentsCount,
    unverifiedReportsCount,
    underReviewReportsCount,
    rejectedReportsCount,
    verifiedReviewsCount,
    averageRating,
    methodologyNote:
      'Trust scores are calculated strictly from verified employer credentials, approved student reviews, and moderator-verified incidents. Unverified allegations and reports under review are displayed separately and never reduce an employer’s trust score.',
    lastCalculatedAt: new Date().toISOString(),
  };

  return tx.employer.update({
    where: { id: employerId },
    data: {
      trustScore: finalScore,
      trustBreakdown: trustBreakdown as unknown as Prisma.InputJsonValue,
      verifiedReviewsCount,
      averageRating,
      verifiedIncidentsCount,
      unverifiedReportsCount,
      underReviewReportsCount,
      rejectedReportsCount,
    },
  });
}

export function slugifyCompanyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
