"use client";

import { memo } from "react";
import { useWithdrawStore } from "@/store/withdraw-store";
import { Button } from "@/components/ui/button";
import type { WithdrawalStatus } from "@/types/withdrawal";

const statusConfig: Record<
  WithdrawalStatus,
  { label: string; color: string; bg: string; dot: string }
> = {
  pending: {
    label: "Pending",
    color: "text-accent-yellow",
    bg: "bg-accent-yellow/10",
    dot: "bg-accent-yellow",
  },
  processing: {
    label: "Processing",
    color: "text-accent-blue",
    bg: "bg-accent-blue/10",
    dot: "bg-accent-blue animate-pulse",
  },
  completed: {
    label: "Completed",
    color: "text-accent-green",
    bg: "bg-accent-green/10",
    dot: "bg-accent-green",
  },
  failed: {
    label: "Failed",
    color: "text-accent-red",
    bg: "bg-accent-red/10",
    dot: "bg-accent-red",
  },
};

export function WithdrawSuccess() {
  const withdrawal = useWithdrawStore((s) => s.withdrawal);
  const reset = useWithdrawStore((s) => s.reset);

  if (!withdrawal) return null;

  const cfg = statusConfig[withdrawal.status];

  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-green/10">
          <svg
            className="h-8 w-8 text-accent-green"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-white">
          Withdrawal submitted
        </h2>
        <p className="text-sm text-gray-500">
          Your request has been received and is being processed.
        </p>
      </div>

      <div className="rounded-2xl border border-surface-border bg-surface-raised p-5">
        <dl className="flex flex-col gap-4 text-sm">
          <Row label="ID" value={withdrawal.id} mono />
          <Row label="Amount" value={String(withdrawal.amount)} />
          <Row label="Destination" value={withdrawal.destination} mono />

          <div className="flex items-center justify-between">
            <dt className="text-gray-500">Status</dt>
            <dd>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.color} ${cfg.bg}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`}
                  aria-hidden="true"
                />
                {cfg.label}
              </span>
            </dd>
          </div>

          <Row
            label="Created"
            value={new Date(withdrawal.created_at).toLocaleString()}
          />
        </dl>
      </div>

      <Button variant="ghost" onClick={reset} className="w-full">
        Make another withdrawal
      </Button>
    </div>
  );
}

const Row = memo(function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-gray-500">{label}</dt>
      <dd
        className={`break-all text-right text-white ${mono ? "font-mono text-xs leading-relaxed" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
});
