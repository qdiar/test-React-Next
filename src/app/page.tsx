import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="animate-fade-in text-center">
        <h1 className="mb-3 text-4xl font-bold tracking-tight text-white">
          Crypto Platform
        </h1>
        <p className="mb-10 text-base text-gray-500">
          Manage your crypto assets securely.
        </p>
        <Link
          href="/withdraw"
          className="inline-flex rounded-xl bg-gradient-brand px-8 py-4 text-sm font-semibold tracking-wide text-white shadow-glow-sm transition-all duration-200 hover:shadow-glow hover:brightness-110 active:scale-[0.97]"
        >
          Withdraw Funds
        </Link>
      </div>
    </main>
  );
}
