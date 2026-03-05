import { NextRequest, NextResponse } from "next/server";
import type { Withdrawal } from "@/types/withdrawal";
import { usedIdempotencyKeys, withdrawalStore } from "@/lib/mock-db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  if (
    !body ||
    typeof body.amount !== "number" ||
    body.amount <= 0 ||
    typeof body.destination !== "string" ||
    !body.destination.trim() ||
    typeof body.idempotency_key !== "string" ||
    !body.idempotency_key
  ) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (usedIdempotencyKeys.has(body.idempotency_key)) {
    return NextResponse.json(
      {
        error: "A withdrawal with this idempotency key already exists.",
        code: "CONFLICT",
      },
      { status: 409 },
    );
  }

  const withdrawal: Withdrawal = {
    id: crypto.randomUUID(),
    amount: body.amount as number,
    destination: body.destination as string,
    status: "pending",
    idempotency_key: body.idempotency_key as string,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  withdrawalStore.set(withdrawal.id, withdrawal);
  usedIdempotencyKeys.add(body.idempotency_key as string);

  return NextResponse.json(withdrawal, { status: 201 });
}
