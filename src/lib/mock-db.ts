import type { Withdrawal } from "@/types/withdrawal";

export const withdrawalStore = new Map<string, Withdrawal>();
export const usedIdempotencyKeys = new Set<string>();
