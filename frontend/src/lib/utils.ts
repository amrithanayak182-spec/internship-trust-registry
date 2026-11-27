import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ReportStatus, ScamCategory, VerificationStatus } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const SCAM_CATEGORY_LABELS: Record<ScamCategory, string> = {
  REGISTRATION_FEE_SCAM: 'Registration / Fee Scam',
  FAKE_COMPANY: 'Fake Company / Shell Entity',
  MISLEADING_DESCRIPTION: 'Misleading Job Description',
  UNPAID_EXPLOITATION: 'Unpaid Work Exploitation',
  FAKE_RECRUITMENT: 'Fake Recruitment Process',
  IDENTITY_THEFT_PHISHING: 'Identity Theft / Phishing',
  OTHER: 'Other Suspicious Activity',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  SUBMITTED: 'Unverified Allegation',
  UNDER_REVIEW: 'Under Moderator Review',
  VERIFIED_INCIDENT: 'Verified Incident',
  REJECTED: 'Rejected / Unsubstantiated',
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  VERIFIED_EMPLOYER: 'Verified Employer',
  PENDING_VERIFICATION: 'Pending Verification',
  UNVERIFIED: 'Unverified',
  CAUTION_ADVISORY: 'Caution Advisory',
  HIGH_RISK_WARNING: 'High-Risk Warning',
};

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getTrustScoreColor(score: number): {
  text: string;
  bg: string;
  ring: string;
  label: string;
} {
  if (score >= 75) {
    return {
      text: 'text-[#16A34A]',
      bg: 'bg-emerald-50 border-emerald-200',
      ring: 'stroke-[#16A34A]',
      label: 'High Trust',
    };
  }
  if (score >= 50) {
    return {
      text: 'text-[#2563EB]',
      bg: 'bg-blue-50 border-blue-200',
      ring: 'stroke-[#2563EB]',
      label: 'Moderate / Neutral',
    };
  }
  if (score >= 30) {
    return {
      text: 'text-[#F59E0B]',
      bg: 'bg-amber-50 border-amber-200',
      ring: 'stroke-[#F59E0B]',
      label: 'Caution Advised',
    };
  }
  return {
    text: 'text-[#DC2626]',
    bg: 'bg-red-50 border-red-200',
    ring: 'stroke-[#DC2626]',
    label: 'High Risk',
  };
}
