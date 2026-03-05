"use client";

import { useWithdrawStore } from "@/store/withdraw-store";
import { Button } from "@/components/ui/button";

export function WithdrawError() {
  const error = useWithdrawStore((s) => s.error);
  const status = useWithdrawStore((s) => s.status);
  const retry = useWithdrawStore((s) => s.retry);
  const reset = useWithdrawStore((s) => s.reset);

  if (!error) return null;

  const isRetrying = status === "loading";

  return (
    <div role="alert" aria-live="assertive" className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-red/10">
          <svg
            className="h-8 w-8 text-accent-red"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-white">
          Withdrawal failed
        </h2>
        <p className="max-w-xs text-sm leading-relaxed text-gray-400">
          {error.message}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {error.retryable && (
          <Button
            onClick={retry}
            loading={isRetrying}
            disabled={isRetrying}
            className="w-full"
            aria-label="Retry withdrawal"
          >
            Retry
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={reset}
          disabled={isRetrying}
          className="w-full"
        >
          Start over
        </Button>
      </div>
    </div>
  );
}
