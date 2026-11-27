# Internship Scam Reporting & Employer Trust Registry

A production-quality full-stack SaaS platform enabling students to verify internship employers, read verified student reviews, inspect transparent employer trust scores, and report suspected internship scams with supporting evidence—while providing moderators with an audit-logged verification console.

## Core Safeguards

- **Strict Separation of Allegations vs. Verified Incidents**: A newly submitted report enters as an `Unverified Allegation` (`SUBMITTED`) and **never** automatically marks an employer as fraudulent or reduces its trust score.
- **Transparent Trust Scoring**: Every employer profile includes a full score breakdown (`baseScore`, `verificationAdjustment`, `reviewAdjustment`, `verifiedIncidentPenalty`, and separate counts for unverified/under-review reports).
- **Evidence-Backed Moderation**: Moderators inspect uploaded screenshots/PDFs (`Multer`), transition statuses (`SUBMITTED` → `UNDER_REVIEW` → `VERIFIED_INCIDENT` / `REJECTED`), record mandatory audit notes, and maintain an immutable `AuditLog`.

## Architecture

```text
internship-trust-registry/
├── frontend/   # Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Shadcn/UI, Recharts, RHF + Zod
├── backend/    # Node.js, Express.js, TypeScript, Prisma ORM, JWT + bcrypt, Multer, Zod
└── database/   # PostgreSQL DDL reference (schema.sql), ERD.md, setup guide
```

## Setup & Running Locally

### 1. Database (PostgreSQL)

Create a PostgreSQL database named `internship_trust_registry` and set `backend/.env`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/internship_trust_registry?schema=public"
JWT_SECRET="your-256-bit-secret-key-at-least-32-chars"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:3000"
UPLOAD_DIR="./uploads"
MAX_FILE_SIZE_MB=5
```

### 2. Backend API (`http://localhost:5000`)

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

### 3. Frontend App (`http://localhost:3000`)

Set `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Then run:

```bash
cd frontend
npm install
npm run dev
```

## Demo Accounts (Seeded)

- **Admin Moderator**: `admin@trustregistry.edu` / `AdminTrust#2026`
- **Student 1**: `arjun.mehta@stanford.edu` / `StudentSafe#2026`
- **Student 2**: `maya.lin@berkeley.edu` / `StudentSafe#2026`
