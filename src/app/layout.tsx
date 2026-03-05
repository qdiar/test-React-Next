import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crypto Withdraw",
  description: "Withdraw funds securely",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-surface font-sans antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-gradient-page"
        />
        <div className="relative">{children}</div>
      </body>
    </html>
  );
}
