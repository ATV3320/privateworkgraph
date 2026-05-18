import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { AppProviders } from "@/components/app-providers";
import { WalletButton } from "@/components/wallet-button";

export const metadata: Metadata = {
  title: "Confidential WorkGraph",
  description: "Private work credentials with encrypted milestone amounts using Fhenix CoFHE.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <AppProviders>
          <header className="border-b-2 border-ink bg-bone/95">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <Link href="/" className="text-xl font-black tracking-tight">
                Confidential WorkGraph
              </Link>
              <nav className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <Link href="/app" className="hover:underline">App</Link>
                <Link href="/app/client/create" className="hover:underline">Create</Link>
                <Link href="/app/client/agreements" className="hover:underline">Client</Link>
                <Link href="/app/freelancer/agreements" className="hover:underline">Freelancer</Link>
                <Link href="/app/private-profile" className="hover:underline">Private Dashboard</Link>
                <Link href="/app/verify" className="hover:underline">Verify</Link>
                <WalletButton />
              </nav>
            </div>
          </header>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
