import Link from "next/link";
import { ContractStatus } from "@/components/contract-status";
import { contractAddresses, deploymentInfo } from "@/lib/contracts";
import { shortAddress } from "@/lib/format";

const cards = [
  ["Client", "Create and fund encrypted work agreements.", "/app/client/create"],
  ["Client Agreements", "Review agreements created by your wallet.", "/app/client/agreements"],
  ["Freelancer", "Accept work, submit proof, and view private credentials.", "/app/freelancer/agreements"],
  ["Private Dashboard", "Decrypt your total earned amount with CoFHE permissions.", "/app/private-profile"],
  ["Verify Profile", "Look up public credential status without exposing earnings.", "/app/verify"],
];

export default function AppHome() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <ContractStatus />
      <section className="mt-8 border-2 border-ink bg-mint p-6 shadow-brutal">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.2em] text-moss">Sepolia test workflow</p>
            <h1 className="mt-2 text-3xl font-black">Create, complete, and verify an encrypted agreement.</h1>
            <p className="mt-3 max-w-2xl font-semibold text-moss">
              Connect to Sepolia, create an agreement, run the client and freelancer actions, then decrypt the private milestone and total earned values from the permitted wallets.
            </p>
          </div>
          <Link href="/app/client/create" className="border-2 border-ink bg-bone px-5 py-3 text-center font-black shadow-brutal transition hover:-translate-y-1">
            Start Working
          </Link>
        </div>
        <div className="mt-5 grid gap-3 text-sm font-mono md:grid-cols-2 xl:grid-cols-4">
          <span>Network: {deploymentInfo.network}</span>
          <span>Chain: {deploymentInfo.chainId}</span>
          <span>Client: connected wallet</span>
          <span>Freelancer: assigned wallet</span>
        </div>
        <div className="mt-4 grid gap-3 text-xs font-mono md:grid-cols-3">
          <span>Escrow {shortAddress(contractAddresses.workEscrow)}</span>
          <span>Registry {shortAddress(contractAddresses.credentialRegistry)}</span>
          <span>Payment token {shortAddress(contractAddresses.mockUSDC)}</span>
        </div>
      </section>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {cards.map(([title, body, href]) => (
          <Link key={title} href={href} className="border-2 border-ink bg-bone p-6 shadow-brutal transition hover:-translate-y-1">
            <h2 className="text-2xl font-black">{title}</h2>
            <p className="mt-3 text-moss">{body}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
