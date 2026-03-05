import { NextRequest, NextResponse } from "next/server";
import { withdrawalStore } from "@/lib/mock-db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const withdrawal = withdrawalStore.get(id);

  if (!withdrawal) {
    return NextResponse.json(
      { error: "Withdrawal not found" },
      { status: 404 },
    );
  }

  return NextResponse.json(withdrawal);
}
