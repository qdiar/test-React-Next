"use client";

import { useWithdrawStore } from "@/store/withdraw-store";
import { WithdrawForm } from "./withdraw-form";
import { WithdrawSuccess } from "./withdraw-success";
import { WithdrawError } from "./withdraw-error";
import Link from "next/link";

export function WithdrawPage() {
  const status = useWithdrawStore((s) => s.status);

  return (
    <div className="w-full max-w-110 animate-fade-in">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 text-sm text-gray-600 transition-colors hover:text-gray-300"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Back
      </Link>

      <div className="rounded-3xl border border-surface-border bg-surface-card shadow-card">
        <div
          aria-hidden="true"
          className="h-px rounded-t-3xl bg-linear-to-r from-transparent via-brand/30 to-transparent"
        />

        <div className="p-8 sm:p-10">
          {(status === "idle" || status === "loading") && (
            <div className="animate-slide-up">
              <div className="mb-8">
                <h1 className="text-[22px] font-bold tracking-tight text-white">
                  Withdraw
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">
                  Send funds to an external wallet address.
                </p>
              </div>
              <WithdrawForm />
            </div>
          )}

          {status === "success" && (
            <div className="animate-scale-in">
              <WithdrawSuccess />
            </div>
          )}

          {status === "error" && (
            <div className="animate-scale-in">
              <WithdrawError />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
