import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MERCHANT_TIERS = ["ENTERPRISE", "GROWTH", "STARTER"] as const;

function buildRailATransactions(railId: string, now: Date) {
  const rows: Array<{
    railId: string;
    merchantTier: string;
    amountUsd: string;
    status: string;
    failureReason: string | null;
    createdAt: Date;
  }> = [];

  for (let i = 0; i < 240; i++) {
    const tier = MERCHANT_TIERS[i % MERCHANT_TIERS.length];
    const baseAmount = tier === "ENTERPRISE" ? 4250 : tier === "GROWTH" ? 1150 : 285;
    const cents = ((i * 37) % 99) / 100;
    const amountUsd = (baseAmount + (i % 11) * 45 + cents).toFixed(2);

    rows.push({
      railId,
      merchantTier: tier,
      amountUsd,
      status: "SUCCESS",
      failureReason: null,
      createdAt: new Date(now.getTime() - (i + 1) * 5 * 60 * 1000),
    });
  }

  // 1 FAILED transaction -> 1 / 241 = 0.41% failure rate
  rows.push({
    railId,
    merchantTier: "GROWTH",
    amountUsd: "840.00",
    status: "FAILED",
    failureReason: "INSUFFICIENT_LIQUIDITY_BUFFER",
    createdAt: new Date(now.getTime() - 42 * 60 * 1000),
  });

  return rows;
}

function buildRailBTransactions(railId: string, now: Date) {
  const rows: Array<{
    railId: string;
    merchantTier: string;
    amountUsd: string;
    status: string;
    failureReason: string | null;
    createdAt: Date;
  }> = [];

  for (let i = 0; i < 154; i++) {
    const tier = MERCHANT_TIERS[i % MERCHANT_TIERS.length];
    const baseAmount = tier === "ENTERPRISE" ? 3800 : tier === "GROWTH" ? 1320 : 340;
    const cents = ((i * 29) % 99) / 100;
    const amountUsd = (baseAmount + (i % 9) * 60 + cents).toFixed(2);

    rows.push({
      railId,
      merchantTier: tier,
      amountUsd,
      status: "SUCCESS",
      failureReason: null,
      createdAt: new Date(now.getTime() - (i + 1) * 8 * 60 * 1000),
    });
  }

  // 26 FAILED transactions totaling exactly $128,450.00 -> 26 / 180 = 14.44% failure rate
  // 25 * 4940.00 + 1 * 4950.00 = 128450.00
  for (let i = 0; i < 26; i++) {
    const amountUsd = i === 25 ? "4950.00" : "4940.00";
    rows.push({
      railId,
      merchantTier: i % 2 === 0 ? "ENTERPRISE" : "GROWTH",
      amountUsd,
      status: "FAILED",
      failureReason: "PARTNER_WEBHOOK_TIMEOUT_5000MS",
      createdAt: new Date(now.getTime() - (i + 1) * 15 * 60 * 1000),
    });
  }

  return rows;
}

async function upsertComplianceTask(input: {
  title: string;
  ownerHandle: string;
  dueDate: Date;
  status: string;
  blockerNote: string | null;
}) {
  const existing = await prisma.complianceTask.findFirst({
    where: { title: input.title },
  });

  if (existing) {
    return prisma.complianceTask.update({
      where: { id: existing.id },
      data: {
        ownerHandle: input.ownerHandle,
        dueDate: input.dueDate,
        status: input.status,
        blockerNote: input.blockerNote,
      },
    });
  }

  return prisma.complianceTask.create({ data: input });
}

async function main() {
  const now = new Date();

  const railA = await prisma.payoutRail.upsert({
    where: { name: "Rail A (Instant Settlement)" },
    update: { status: "HEALTHY", slaMs: 3000 },
    create: {
      name: "Rail A (Instant Settlement)",
      slaMs: 3000,
      status: "HEALTHY",
    },
  });

  const railB = await prisma.payoutRail.upsert({
    where: { name: "Rail B (Partner Bank B)" },
    update: { status: "DEGRADED", slaMs: 5000 },
    create: {
      name: "Rail B (Partner Bank B)",
      slaMs: 5000,
      status: "DEGRADED",
    },
  });

  // Reset transactions for the two seeded rails so repeated runs stay deterministic
  await prisma.$transaction(async (tx) => {
    await tx.transaction.deleteMany({
      where: { railId: { in: [railA.id, railB.id] } },
    });

    await tx.transaction.createMany({
      data: [
        ...buildRailATransactions(railA.id, now),
        ...buildRailBTransactions(railB.id, now),
      ],
    });
  });

  const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);

  await upsertComplianceTask({
    title: "Q1 Payment Institution License Audit Evidence",
    ownerHandle: "@ada.compliance",
    dueDate: twoDaysFromNow,
    status: "BLOCKED",
    blockerNote: "Awaiting updated AML transaction monitoring export",
  });

  await upsertComplianceTask({
    title: "Partner Bank B SLA Incident Review",
    ownerHandle: "@chidi.ops",
    dueDate: yesterday,
    status: "OVERDUE",
    blockerNote: null,
  });

  const existingInitLog = await prisma.auditLog.findFirst({
    where: {
      eventType: "SYSTEM_INITIALIZED",
      actor: "SYSTEM_SEED",
    },
  });

  if (!existingInitLog) {
    await prisma.auditLog.create({
      data: {
        eventType: "SYSTEM_INITIALIZED",
        actor: "SYSTEM_SEED",
        metadata: {
          railsSeeded: 2,
          railATransactions: 241,
          railBTransactions: 180,
          complianceTasksSeeded: 2,
        },
      },
    });
  }

  console.log("Seed completed: Rail A, Rail B, 2 compliance tasks, and initial audit log.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
