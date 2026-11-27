-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED_EMPLOYER', 'CAUTION_ADVISORY', 'HIGH_RISK_WARNING');

-- CreateEnum
CREATE TYPE "ScamCategory" AS ENUM ('REGISTRATION_FEE_SCAM', 'FAKE_COMPANY', 'MISLEADING_DESCRIPTION', 'UNPAID_EXPLOITATION', 'FAKE_RECRUITMENT', 'IDENTITY_THEFT_PHISHING', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'VERIFIED_INCIDENT', 'REJECTED');

-- CreateEnum
CREATE TYPE "ReviewModerationStatus" AS ENUM ('APPROVED', 'PENDING', 'HIDDEN');

-- CreateEnum
CREATE TYPE "AuditActionType" AS ENUM ('REPORT_SUBMITTED', 'REPORT_STATUS_CHANGED', 'EMPLOYER_CREATED', 'EMPLOYER_VERIFICATION_CHANGED', 'TRUST_SCORE_RECALCULATED', 'REVIEW_MODERATED', 'EVIDENCE_UPLOADED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "university" TEXT,
    "graduation_year" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "domain" TEXT,
    "website" TEXT,
    "industry" TEXT NOT NULL,
    "headquarters" TEXT,
    "company_size" TEXT,
    "registration_number" TEXT,
    "description" TEXT NOT NULL,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "verification_notes" TEXT,
    "verified_at" TIMESTAMP(3),
    "trust_score" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    "trust_breakdown" JSONB NOT NULL DEFAULT '{}',
    "verified_reviews_count" INTEGER NOT NULL DEFAULT 0,
    "average_rating" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "verified_incidents_count" INTEGER NOT NULL DEFAULT 0,
    "unverified_reports_count" INTEGER NOT NULL DEFAULT 0,
    "under_review_reports_count" INTEGER NOT NULL DEFAULT 0,
    "rejected_reports_count" INTEGER NOT NULL DEFAULT 0,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scam_reports" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "employer_id" TEXT NOT NULL,
    "reporter_id" TEXT NOT NULL,
    "scam_category" "ScamCategory" NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "title" TEXT NOT NULL,
    "role_offered" TEXT NOT NULL,
    "platform_found" TEXT NOT NULL,
    "incident_date" TIMESTAMP(3) NOT NULL,
    "financial_loss_amount" DOUBLE PRECISION,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "description" TEXT NOT NULL,
    "red_flags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_anonymous_public" BOOLEAN NOT NULL DEFAULT true,
    "severity_score" INTEGER NOT NULL DEFAULT 2,
    "moderator_id" TEXT,
    "moderator_notes" TEXT,
    "rejection_reason" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scam_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_evidence" (
    "id" TEXT NOT NULL,
    "report_id" TEXT NOT NULL,
    "uploaded_by_id" TEXT NOT NULL,
    "original_file_name" TEXT NOT NULL,
    "stored_file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "file_url" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_status_history" (
    "id" TEXT NOT NULL,
    "report_id" TEXT NOT NULL,
    "changed_by_id" TEXT NOT NULL,
    "from_status" "ReportStatus",
    "to_status" "ReportStatus" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employer_reviews" (
    "id" TEXT NOT NULL,
    "employer_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "role_title" TEXT NOT NULL,
    "internship_type" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "stipend_fairness" INTEGER NOT NULL,
    "mentorship_quality" INTEGER NOT NULL,
    "transparency_rating" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "pros" TEXT NOT NULL,
    "cons" TEXT NOT NULL,
    "would_recommend" BOOLEAN NOT NULL,
    "moderation_status" "ReviewModerationStatus" NOT NULL DEFAULT 'APPROVED',
    "moderation_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employer_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action_type" "AuditActionType" NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "employers_slug_key" ON "employers"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "employers_domain_key" ON "employers"("domain");

-- CreateIndex
CREATE INDEX "employers_name_idx" ON "employers"("name");

-- CreateIndex
CREATE INDEX "employers_industry_idx" ON "employers"("industry");

-- CreateIndex
CREATE INDEX "employers_verification_status_idx" ON "employers"("verification_status");

-- CreateIndex
CREATE INDEX "employers_trust_score_idx" ON "employers"("trust_score");

-- CreateIndex
CREATE UNIQUE INDEX "scam_reports_reference_code_key" ON "scam_reports"("reference_code");

-- CreateIndex
CREATE INDEX "scam_reports_employer_id_status_idx" ON "scam_reports"("employer_id", "status");

-- CreateIndex
CREATE INDEX "scam_reports_reporter_id_idx" ON "scam_reports"("reporter_id");

-- CreateIndex
CREATE INDEX "scam_reports_scam_category_idx" ON "scam_reports"("scam_category");

-- CreateIndex
CREATE INDEX "scam_reports_status_idx" ON "scam_reports"("status");

-- CreateIndex
CREATE INDEX "scam_reports_created_at_idx" ON "scam_reports"("created_at");

-- CreateIndex
CREATE INDEX "report_evidence_report_id_idx" ON "report_evidence"("report_id");

-- CreateIndex
CREATE INDEX "report_status_history_report_id_idx" ON "report_status_history"("report_id");

-- CreateIndex
CREATE INDEX "employer_reviews_employer_id_moderation_status_idx" ON "employer_reviews"("employer_id", "moderation_status");

-- CreateIndex
CREATE INDEX "employer_reviews_author_id_idx" ON "employer_reviews"("author_id");

-- CreateIndex
CREATE UNIQUE INDEX "employer_reviews_employer_id_author_id_key" ON "employer_reviews"("employer_id", "author_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_type_idx" ON "audit_logs"("action_type");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "employers" ADD CONSTRAINT "employers_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scam_reports" ADD CONSTRAINT "scam_reports_employer_id_fkey" FOREIGN KEY ("employer_id") REFERENCES "employers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scam_reports" ADD CONSTRAINT "scam_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scam_reports" ADD CONSTRAINT "scam_reports_moderator_id_fkey" FOREIGN KEY ("moderator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "scam_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_status_history" ADD CONSTRAINT "report_status_history_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "scam_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_status_history" ADD CONSTRAINT "report_status_history_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employer_reviews" ADD CONSTRAINT "employer_reviews_employer_id_fkey" FOREIGN KEY ("employer_id") REFERENCES "employers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employer_reviews" ADD CONSTRAINT "employer_reviews_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
