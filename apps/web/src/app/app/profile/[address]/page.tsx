"use client";

import { use } from "react";
import { isAddress } from "viem";
import { useReadContract } from "wagmi";
import { abis, contractAddresses } from "@/lib/contracts";
import { shortAddress } from "@/lib/format";
import { toPublicProfile } from "@/lib/wave1";

export default function PublicProfilePage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params);
  const valid = isAddress(address);
  const { data, isLoading, error } = useReadContract({
    address: contractAddresses.credentialRegistry,
    abi: abis.credentialRegistry,
    functionName: "getPublicProfile",
    args: valid ? [address] : undefined,
    query: { enabled: valid },
  });
  const profile = toPublicProfile(data);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-black">Public Profile</h1>
      {!valid ? <p className="mt-4 text-red-700">Invalid address.</p> : null}
      {valid ? <p className="mt-3 font-mono text-moss">{shortAddress(address)}</p> : null}
      {isLoading ? <p className="mt-4">Loading profile...</p> : null}
      {error ? <p className="mt-4 text-red-700">{error.message}</p> : null}
      {profile ? (
        <section className="mt-6 grid gap-4 border-2 border-ink bg-bone p-5 shadow-brutal">
          <p><strong>Completed verified work:</strong> {profile.completedAgreements.toString()}</p>
          <p><strong>Verified freelancer:</strong> {profile.exists ? "Yes" : "Not yet"}</p>
          <p><strong>Has private income credential:</strong> {profile.hasPrivateCredential ? "Yes" : "No"}</p>
          <p className="text-moss">Private earnings are not exposed on public profiles.</p>
        </section>
      ) : null}
    </main>
  );
}
