import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const railsCount = await prisma.payoutRail.count();

    return NextResponse.json(
      {
        status: "ok",
        railsCount,
        timestamp,
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";

    return NextResponse.json(
      {
        status: "error",
        error: message,
        timestamp,
      },
      { status: 500 }
    );
  }
}
