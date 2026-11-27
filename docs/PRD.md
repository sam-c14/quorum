# PRD: Quorum (Fintech AI Chief of Staff) — Milestone 0 & 1 Initial Setup

## 1. Objective
Scaffold the initial full-stack TypeScript repository for **Quorum** (Fintech AI Chief of Staff), configure the database schema, seed realistic fintech ledger/compliance data, and ship a clean, deployed executive dashboard shell to `main` on Vercel with a working `/api/health` endpoint and seeded KPI overview.

---

## 2. Tech Stack & Conventions
* **Framework:** Next.js 15 (App Router) + TypeScript (`strict: true`)
* **Package Manager:** `pnpm`
* **Styling & UI:** Tailwind CSS + `lucide-react` (clean institutional dark/slate executive theme)
* **Database & ORM:** Supabase PostgreSQL + Prisma ORM (`@prisma/client`)
* **AI & Validation:** Vercel AI SDK (`ai`, `@ai-sdk/google` or `@ai-sdk/anthropic`) + `zod`
* **Integrations:** `@slack/web-api` (configured via environment variables; wired in M2)
* **Deployment Target:** Vercel (auto-deploy on push to `main`)

---

## 3. Repository & Directory Structure
Initialize the project using `pnpm create next-app@latest` and organize into the following structure:

```text
quorum-cos/
├── prisma/
│   ├── schema.prisma          # Ledger, compliance, HITL actions & audit log models
│   └── seed.ts                # Deterministic fintech anomaly seed script
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── health/
│   │   │       └── route.ts   # DB connectivity & environment readiness check
│   │   ├── layout.tsx         # Executive shell layout + metadata
│   │   └── page.tsx           # Initial dashboard displaying live seeded KPIs & status
│   ├── components/
│   │   ├── navbar.tsx         # Top header with workspace status & "Generate Digest" CTA stub
│   │   └── kpi-cards.tsx      # Server-rendered ledger health & compliance summary cards
│   └── lib/
│       ├── prisma.ts          # Singleton PrismaClient instance for serverless/Vercel
│       └── env.ts             # Zod-validated environment variables
├── .env.example               # Template for required environment variables
├── package.json
└── README.md
```

---

## 4. Environment Variables (.env.example)
Create .env.example and configure these in Vercel Project Settings before deploying:

```text
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region][.pooler.supabase.com:6543/postgres?pgbouncer=true](https://.pooler.supabase.com:6543/postgres?pgbouncer=true)"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region][.pooler.supabase.com:5432/postgres](https://.pooler.supabase.com:5432/postgres)"

# AI Provider (configure at least one)
GOOGLE_GENERATIVE_AI_API_KEY=""
ANTHROPIC_API_KEY=""

# Slack Single-Workspace Bot Config (for M2)
SLACK_BOT_TOKEN="xoxb-..."
SLACK_OPS_CHANNEL_ID=""
SLACK_COMPLIANCE_CHANNEL_ID=""
SLACK_LEADERSHIP_CHANNEL_ID=""
```

## 5. Database Schema (prisma/schema.prisma)
Implement the exact schema below to support deterministic metric queries and Human-in-the-Loop (HITL) governance:

```text
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

model PayoutRail {
  id           String        @id @default(cuid())
  name         String        @unique
  slaMs        Int           @default(3000)
  status       String        @default("HEALTHY") // HEALTHY, DEGRADED, DOWN
  transactions Transaction[]
}

model Transaction {
  id            String     @id @default(cuid())
  railId        String
  rail          PayoutRail @relation(fields: [railId], references: [id])
  merchantTier  String     // ENTERPRISE, GROWTH, STARTER
  amountUsd     Decimal    @db.Decimal(12, 2)
  status        String     // SUCCESS, FAILED, PENDING
  failureReason String?
  createdAt     DateTime   @default(now())

  @@index([railId, createdAt])
}

model ComplianceTask {
  id          String   @id @default(cuid())
  title       String
  ownerHandle String
  dueDate     DateTime
  status      String   // IN_PROGRESS, BLOCKED, OVERDUE, COMPLETED
  blockerNote String?
}

model ProposedAction {
  id            String    @id @default(cuid())
  briefingId    String
  actionType    String    // SLACK_POST, LINEAR_TICKET
  targetChannel String
  draftContent  String
  status        String    @default("PENDING_APPROVAL") // PENDING_APPROVAL, APPROVED, REJECTED
  approvedBy    String?
  executedAt    DateTime?
  createdAt     DateTime  @default(now())
}

model AuditLog {
  id        String   @id @default(cuid())
  eventType String   // BRIEFING_GENERATED, PII_REDACTED, ACTION_APPROVED
  actor     String
  metadata  Json
  createdAt DateTime @default(now())
}
```

## 6. Seed Script Requirements (prisma/seed.ts)
Write an idempotent seed script (pnpm prisma db seed) that populates:

Two Payout Rails:

Rail A (Instant Settlement) — HEALTHY, 240 SUCCESS transactions and 1 FAILED transaction (0.41% failure rate).

Rail B (Partner Bank B) — DEGRADED, 154 SUCCESS transactions and 26 FAILED transactions (14.44% failure rate, totaling $128,450.00 failed volume, failureReason: "PARTNER_WEBHOOK_TIMEOUT_5000MS").

Two Compliance Tasks:

Q1 Payment Institution License Audit Evidence — BLOCKED (@ada.compliance, due in 2 days, blocker: "Awaiting updated AML transaction monitoring export").

Partner Bank B SLA Incident Review — OVERDUE (@chidi.ops, due yesterday).

One Initial Audit Log Entry:

eventType: "SYSTEM_INITIALIZED", actor: "SYSTEM_SEED".

## 7. Initial UI & API Deliverables (For Vercel Preview)
GET /api/health:

Queries prisma.payoutRail.count() and returns HTTP 200 with { status: "ok", railsCount, timestamp }, or HTTP 500 if DB connection fails.

Executive Dashboard Shell (src/app/page.tsx):

Top navigation bar displaying Quorum — Fintech AI Chief of Staff, an environment status indicator (DB Connected / PII Guardrail Active), and a primary "Generate Executive Digest" button (styled and ready to wire to the AI route in M2).

Top KPI Row (Live from Postgres):

24h Total Payment Volume (TPV)

Rail B Failure Rate (14.44% highlighted in amber/red)

At-Risk Volume ($128,450.00)

Blocked/Overdue Compliance Tasks (2)

Placeholder Panels: Clean empty-state cards for Latest Executive Briefing and Human-in-the-Loop Approval Queue so the deployed URL looks complete and pitch-ready immediately.

## 8. Execution Checklist & Definition of Done
[ ] Scaffold Next.js 15 App Router project with TypeScript, Tailwind CSS, and pnpm.

[ ] Install dependencies: prisma, @prisma/client, ai, @ai-sdk/google, @slack/web-api, zod, lucide-react.

[ ] Configure postinstall: "prisma generate" in package.json so Vercel builds never fail on missing Prisma Client.

[ ] Push schema (pnpm prisma db push) and execute seed script (pnpm prisma db seed) against Supabase PostgreSQL.

[ ] Verify pnpm build passes locally with zero TypeScript or ESLint errors.

[ ] Push to main, connect repository to Vercel, add DATABASE_URL and DIRECT_URL, and verify live deployment URL + /api/health returns 200 OK.