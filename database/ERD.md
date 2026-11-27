# Database Architecture & Entity-Relationship Documentation

## Relational Overview

PostgreSQL is the single source of truth for the **Internship Scam Reporting & Employer Trust Registry**. Schema migrations and typed queries are managed via **Prisma ORM** (`backend/prisma/schema.prisma`).

### Core Design Principles

1. **Separation of Allegations vs. Verified Incidents**
   - `scam_reports.status` strictly separates `SUBMITTED` (unverified allegation), `UNDER_REVIEW`, `VERIFIED_INCIDENT`, and `REJECTED`.
   - `employers` caches verified vs. unverified counts (`verified_incidents_count`, `unverified_reports_count`, `under_review_reports_count`, `rejected_reports_count`), and only `VERIFIED_INCIDENT` reports reduce `trust_score`.
   - `employers.trust_breakdown` stores the JSON explanation of every point added or deducted so students can audit why an employer has a given score.

2. **Immutable Auditability**
   - Every status transition on a report inserts a row into `report_status_history` and `audit_logs`.
   - Every employer verification change or review moderation action is recorded in `audit_logs`.

3. **Data Integrity**
   - UUID primary keys across all tables.
   - Cascading deletes for dependent child artifacts (`report_evidence`, `report_status_history`, `scam_reports`, `employer_reviews`) while preserving `audit_logs` via `ON DELETE SET NULL`.
   - Unique constraint `(employer_id, author_id)` on `employer_reviews` ensures one review per student per employer.

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ EMPLOYERS : "creates"
    USERS ||--o{ SCAM_REPORTS : "submits"
    USERS ||--o{ SCAM_REPORTS : "moderates"
    USERS ||--o{ REPORT_EVIDENCE : "uploads"
    USERS ||--o{ REPORT_STATUS_HISTORY : "records"
    USERS ||--o{ EMPLOYER_REVIEWS : "authors"
    USERS ||--o{ AUDIT_LOGS : "performs"

    EMPLOYERS ||--o{ SCAM_REPORTS : "receives"
    EMPLOYERS ||--o{ EMPLOYER_REVIEWS : "has"

    SCAM_REPORTS ||--o{ REPORT_EVIDENCE : "contains"
    SCAM_REPORTS ||--o{ REPORT_STATUS_HISTORY : "tracks"
```
