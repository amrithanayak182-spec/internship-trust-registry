export type UserRole = 'STUDENT' | 'ADMIN';

export type VerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED_EMPLOYER'
  | 'CAUTION_ADVISORY'
  | 'HIGH_RISK_WARNING';

export type ScamCategory =
  | 'REGISTRATION_FEE_SCAM'
  | 'FAKE_COMPANY'
  | 'MISLEADING_DESCRIPTION'
  | 'UNPAID_EXPLOITATION'
  | 'FAKE_RECRUITMENT'
  | 'IDENTITY_THEFT_PHISHING'
  | 'OTHER';

export type ReportStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED_INCIDENT'
  | 'REJECTED';

export type ReviewModerationStatus = 'APPROVED' | 'PENDING' | 'HIDDEN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  university: string | null;
  graduationYear: number | null;
  createdAt?: string;
}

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
  lastCalculatedAt?: string;
}

export interface Employer {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  website: string | null;
  industry: string;
  headquarters: string | null;
  companySize: string | null;
  registrationNumber?: string | null;
  description: string;
  verificationStatus: VerificationStatus;
  verificationNotes?: string | null;
  verifiedAt: string | null;
  trustScore: number;
  trustBreakdown?: TrustBreakdown;
  verifiedReviewsCount: number;
  averageRating: number;
  verifiedIncidentsCount: number;
  unverifiedReportsCount: number;
  underReviewReportsCount: number;
  rejectedReportsCount: number;
  createdAt?: string;
  updatedAt: string;
}

export interface ReportEvidence {
  id: string;
  reportId: string;
  originalFileName: string;
  storedFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileUrl: string;
  description: string | null;
  createdAt: string;
}

export interface ReportStatusHistoryItem {
  id: string;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  note: string | null;
  createdAt: string;
  changedBy?: {
    id: string;
    fullName: string;
    role: UserRole;
  };
}

export interface ScamReport {
  id: string;
  referenceCode: string;
  employerId: string;
  scamCategory: ScamCategory;
  status: ReportStatus;
  title: string;
  roleOffered: string;
  platformFound: string;
  incidentDate: string;
  financialLossAmount: number | null;
  currency: string;
  description: string;
  redFlags: string[];
  isAnonymousPublic: boolean;
  severityScore: number;
  moderatorNotes: string | null;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  reporterLabel?: string;
  evidenceCount?: number;
  employer?: Partial<Employer> & { id: string; name: string; slug: string };
  reporter?: { id: string; fullName: string; email?: string; university: string | null };
  moderator?: { id: string; fullName: string; email: string } | null;
  evidence?: ReportEvidence[];
  statusHistory?: ReportStatusHistoryItem[];
  _count?: { evidence: number };
}

export interface EmployerReview {
  id: string;
  employerId: string;
  authorId: string;
  roleTitle: string;
  internshipType: string;
  rating: number;
  stipendFairness: number;
  mentorshipQuality: number;
  transparencyRating: number;
  title: string;
  pros: string;
  cons: string;
  wouldRecommend: boolean;
  moderationStatus: ReviewModerationStatus;
  moderationNote?: string | null;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    fullName: string;
    email?: string;
    university: string | null;
    graduationYear?: number | null;
  };
  employer?: {
    id: string;
    name: string;
    slug: string;
    industry?: string;
    verificationStatus?: VerificationStatus;
    trustScore?: number;
  };
}

export interface AuditLogItem {
  id: string;
  actionType: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actor?: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
