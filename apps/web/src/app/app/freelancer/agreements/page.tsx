"use client";

import Link from "next/link";
import { useAccount, useReadContract } from "wagmi";
import { abis, contractAddresses } from "@/lib/contracts";

export default function FreelancerAgreementsPage() {
  const { address } = useAccount();
  const { data, isLoading, error } = useReadContract({
    address: contractAddresses.workEscrow,
    abi: abis.workEscrow,
    functionName: "getFreelancerAgreementIds",
    args: address ? [address] : undefined,
    account: address,
    query: { enabled: Boolean(address) },
  });
  const ids = [...(data ?? [])];

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-4xl font-black">Freelancer Agreements</h1>
      {!address ? <p className="mt-4 text-moss">Connect your freelancer wallet to load agreements.</p> : null}
      {isLoading ? <p className="mt-4">Loading agreements...</p> : null}
      {error ? <p className="mt-4 text-red-700">{error.message}</p> : null}
      <div className="mt-6 grid gap-3">
        {ids.map((id) => (
          <Link key={id.toString()} href={`/app/agreement/${id}`} className="border-2 border-ink bg-bone p-4 font-black shadow-brutal transition hover:-translate-y-1">
            Agreement #{id.toString()}
          </Link>
        ))}
        {address && !isLoading && ids.length === 0 ? <p className="text-moss">No freelancer agreements found for this wallet.</p> : null}
      </div>
    </main>
  );
}
