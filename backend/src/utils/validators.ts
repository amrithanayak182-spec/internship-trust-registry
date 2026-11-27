import { z } from 'zod';
import {
  ReportStatus,
  ReviewModerationStatus,
  ScamCategory,
  VerificationStatus,
} from '@prisma/client';

export const registerSchema = z.object({
  email: z.string().email('Valid email address is required').toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  fullName: z.string().min(2, 'Full name is required').max(120).trim(),
  university: z.string().max(150).trim().optional().or(z.literal('')),
  graduationYear: z.coerce.number().int().min(2000).max(2035).optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const createEmployerSchema = z.object({
  name: z.string().min(2, 'Company name must be at least 2 characters').max(180).trim(),
  domain: z
    .string()
    .max(180)
    .trim()
    .toLowerCase()
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] : undefined)),
  website: z
    .string()
    .url('Website must be a valid URL (e.g. https://company.com)')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : undefined)),
  industry: z.string().min(2, 'Industry is required').max(120).trim(),
  headquarters: z.string().max(150).trim().optional().or(z.literal('')),
  companySize: z.string().max(80).trim().optional().or(z.literal('')),
  registrationNumber: z.string().max(120).trim().optional().or(z.literal('')),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000).trim(),
});

export const updateEmployerAdminSchema = createEmployerSchema.partial().extend({
  verificationStatus: z.nativeEnum(VerificationStatus).optional(),
  verificationNotes: z.string().max(2000).trim().optional().nullable(),
});

export const createReportSchema = z.object({
  employerId: z.string().uuid('Valid employer is required'),
  scamCategory: z.nativeEnum(ScamCategory),
  title: z.string().min(5, 'Title must be at least 5 characters').max(200).trim(),
  roleOffered: z.string().min(2, 'Role offered is required').max(150).trim(),
  platformFound: z.string().min(2, 'Platform where internship was found is required').max(100).trim(),
  incidentDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid incident date is required',
  }),
  financialLossAmount: z.coerce.number().min(0).max(1000000).optional().nullable(),
  currency: z.string().min(3).max(6).default('USD'),
  description: z.string().min(25, 'Please provide at least 25 characters describing what happened').max(5000).trim(),
  redFlags: z
    .union([z.array(z.string().trim()), z.string()])
    .optional()
    .transform((val) => {
      if (!val) return [];
      if (Array.isArray(val)) return val.filter(Boolean);
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
      } catch {
        return val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }),
  isAnonymousPublic: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((val) => {
      if (typeof val === 'boolean') return val;
      if (val === 'false') return false;
      return true;
    }),
});

export const updateReportDraftSchema = createReportSchema
  .omit({ employerId: true })
  .partial();

export const moderateReportStatusSchema = z.object({
  status: z.nativeEnum(ReportStatus),
  severityScore: z.coerce.number().int().min(1).max(4).optional(),
  moderatorNotes: z.string().min(3, 'Moderator note is required for auditability').max(3000).trim(),
  rejectionReason: z.string().max(2000).trim().optional().nullable(),
  employerVerificationStatus: z.nativeEnum(VerificationStatus).optional(),
});

export const createReviewSchema = z.object({
  roleTitle: z.string().min(2, 'Role title is required').max(150).trim(),
  internshipType: z.enum(['PAID', 'STIPEND', 'UNPAID', 'REMOTE', 'HYBRID', 'ONSITE']),
  rating: z.coerce.number().int().min(1).max(5),
  stipendFairness: z.coerce.number().int().min(1).max(5),
  mentorshipQuality: z.coerce.number().int().min(1).max(5),
  transparencyRating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(4, 'Review headline is required').max(180).trim(),
  pros: z.string().min(10, 'Please share positive aspects (min 10 chars)').max(2500).trim(),
  cons: z.string().min(10, 'Please share areas for improvement (min 10 chars)').max(2500).trim(),
  wouldRecommend: z.boolean(),
});

export const moderateReviewSchema = z.object({
  moderationStatus: z.nativeEnum(ReviewModerationStatus),
  moderationNote: z.string().max(1000).trim().optional().nullable(),
});
