# Database Setup & Documentation

## Architecture

- **Primary Database**: PostgreSQL 15+
- **ORM & Migrations**: Prisma ORM (`backend/prisma/schema.prisma`)
- **DDL Reference**: [schema.sql](./schema.sql)
- **Entity Relationships**: [ERD.md](./ERD.md)

## Quick Setup

1. Ensure PostgreSQL is running locally or via Docker/cloud and configure `backend/.env`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/internship_trust_registry?schema=public"
   ```
2. Run Prisma migrations from `backend/`:
   ```bash
   npx prisma migrate dev --name init
   ```
3. Seed sample employers, student accounts, admin moderator account, reviews, and scam reports across all lifecycle states:
   ```bash
   npm run prisma:seed
   ```

## Demo Credentials (after seeding)

- **Admin Moderator**: `admin@trustregistry.edu` / `AdminTrust#2026`
- **Student Account 1**: `arjun.mehta@stanford.edu` / `StudentSafe#2026`
- **Student Account 2**: `maya.lin@berkeley.edu` / `StudentSafe#2026`
