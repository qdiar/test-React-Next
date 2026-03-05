import type { Metadata } from "next";
import { WithdrawPage } from "@/components/withdraw/withdraw-page";

export const metadata: Metadata = {
  title: "Withdraw | Crypto Platform",
};

export default function Page() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <WithdrawPage />
    </main>
  );
}
