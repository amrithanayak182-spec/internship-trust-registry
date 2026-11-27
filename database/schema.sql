-- Internship Scam Reporting & Employer Trust Registry
-- PostgreSQL DDL Reference Schema
-- Matches backend/prisma/schema.prisma

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE user_role AS ENUM ('STUDENT', 'ADMIN');

CREATE TYPE verification_status AS ENUM (
  'UNVERIFIED',
  'PENDING_VERIFICATION',
  'VERIFIED_EMPLOYER',
  'CAUTION_ADVISORY',
  'HIGH_RISK_WARNING'
);

CREATE TYPE scam_category AS ENUM (
  'REGISTRATION_FEE_SCAM',
  'FAKE_COMPANY',
  'MISLEADING_DESCRIPTION',
  'UNPAID_EXPLOITATION',
  'FAKE_RECRUITMENT',
  'IDENTITY_THEFT_PHISHING',
  'OTHER'
);

CREATE TYPE report_status AS ENUM (
  'SUBMITTED',
  'UNDER_REVIEW',
  'VERIFIED_INCIDENT',
  'REJECTED'
);

CREATE TYPE review_moderation_status AS ENUM (
  'APPROVED',
  'PENDING',
  'HIDDEN'
);

CREATE TYPE audit_action_type AS ENUM (
  'REPORT_SUBMITTED',
  'REPORT_STATUS_CHANGED',
  'EMPLOYER_CREATED',
  'EMPLOYER_VERIFICATION_CHANGED',
  'TRUST_SCORE_RECALCULATED',
  'REVIEW_MODERATED',
  'EVIDENCE_UPLOADED'
);

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'STUDENT',
  university VARCHAR(255),
  graduation_year INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role);

-- Employers
CREATE TABLE employers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  domain VARCHAR(255) UNIQUE,
  website VARCHAR(512),
  industry VARCHAR(150) NOT NULL,
  headquarters VARCHAR(255),
  company_size VARCHAR(100),
  registration_number VARCHAR(150),
  description TEXT NOT NULL,
  verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
  verification_notes TEXT,
  verified_at TIMESTAMPTZ,
  trust_score DOUBLE PRECISION NOT NULL DEFAULT 50.0,
  trust_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_reviews_count INTEGER NOT NULL DEFAULT 0,
  average_rating DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  verified_incidents_count INTEGER NOT NULL DEFAULT 0,
  unverified_reports_count INTEGER NOT NULL DEFAULT 0,
  under_review_reports_count INTEGER NOT NULL DEFAULT 0,
  rejected_reports_count INTEGER NOT NULL DEFAULT 0,
  created_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_employers_name ON employers(name);
CREATE INDEX idx_employers_industry ON employers(industry);
CREATE INDEX idx_employers_verification_status ON employers(verification_status);
CREATE INDEX idx_employers_trust_score ON employers(trust_score);

-- Scam Reports
CREATE TABLE scam_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code VARCHAR(50) NOT NULL UNIQUE,
  employer_id UUID NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scam_category scam_category NOT NULL,
  status report_status NOT NULL DEFAULT 'SUBMITTED',
  title VARCHAR(255) NOT NULL,
  role_offered VARCHAR(255) NOT NULL,
  platform_found VARCHAR(150) NOT NULL,
  incident_date TIMESTAMPTZ NOT NULL,
  financial_loss_amount DOUBLE PRECISION,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  description TEXT NOT NULL,
  red_flags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_anonymous_public BOOLEAN NOT NULL DEFAULT TRUE,
  severity_score INTEGER NOT NULL DEFAULT 2 CHECK (severity_score BETWEEN 1 AND 4),
  moderator_id UUID REFERENCES users(id) ON DELETE SET NULL,
  moderator_notes TEXT,
  rejection_reason TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_scam_reports_employer_status ON scam_reports(employer_id, status);
CREATE INDEX idx_scam_reports_reporter ON scam_reports(reporter_id);
CREATE INDEX idx_scam_reports_category ON scam_reports(scam_category);
CREATE INDEX idx_scam_reports_status ON scam_reports(status);
CREATE INDEX idx_scam_reports_created_at ON scam_reports(created_at);

-- Report Evidence
CREATE TABLE report_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES scam_reports(id) ON DELETE CASCADE,
  uploaded_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_file_name VARCHAR(255) NOT NULL,
  stored_file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  file_url VARCHAR(512) NOT NULL,
  description VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_evidence_report ON report_evidence(report_id);

-- Report Status History
CREATE TABLE report_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES scam_reports(id) ON DELETE CASCADE,
  changed_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_status report_status,
  to_status report_status NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_status_history_report ON report_status_history(report_id);

-- Employer Reviews
CREATE TABLE employer_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id UUID NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_title VARCHAR(255) NOT NULL,
  internship_type VARCHAR(50) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  stipend_fairness INTEGER NOT NULL CHECK (stipend_fairness BETWEEN 1 AND 5),
  mentorship_quality INTEGER NOT NULL CHECK (mentorship_quality BETWEEN 1 AND 5),
  transparency_rating INTEGER NOT NULL CHECK (transparency_rating BETWEEN 1 AND 5),
  title VARCHAR(255) NOT NULL,
  pros TEXT NOT NULL,
  cons TEXT NOT NULL,
  would_recommend BOOLEAN NOT NULL,
  moderation_status review_moderation_status NOT NULL DEFAULT 'APPROVED',
  moderation_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (employer_id, author_id)
);

CREATE INDEX idx_employer_reviews_emp_mod ON employer_reviews(employer_id, moderation_status);
CREATE INDEX idx_employer_reviews_author ON employer_reviews(author_id);

-- Audit Logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action_type audit_action_type NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id VARCHAR(255) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_action ON audit_logs(action_type);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
