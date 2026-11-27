# Quorum — Fintech AI Chief of Staff

Executive ledger health, compliance tracking, and Human-in-the-Loop (HITL) governance dashboard built with Next.js 15, TypeScript, Tailwind CSS, Prisma, and Supabase PostgreSQL.

## Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL` and `DIRECT_URL` (Supabase PostgreSQL), plus at least one AI provider key (`GOOGLE_GENERATIVE_AI_API_KEY` or `ANTHROPIC_API_KEY`) and Slack credentials for Milestone 2.

3. Push the Prisma schema and run the deterministic seed script:
   ```bash
   pnpm prisma db push
   pnpm prisma db seed
   ```

4. Start the development server:
   ```bash
   pnpm dev
   ```

## Verification

- Health check endpoint: `GET /api/health` returns `{ status: "ok", railsCount, timestamp }` with HTTP 200 when connected to PostgreSQL.
- Production build:
  ```bash
  pnpm build
  ```
