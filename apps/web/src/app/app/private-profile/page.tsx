"use client";

import { useState } from "react";
import { useAccount, usePublicClient, useReadContract, useWalletClient } from "wagmi";
import { abis, contractAddresses } from "@/lib/contracts";
import { decryptUint64ForView } from "@/lib/cofhe";
import { formatUsdc } from "@/lib/format";
import { toPublicProfile } from "@/lib/wave1";

export default function PrivateProfilePage() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const [decrypted, setDecrypted] = useState<bigint | null>(null);
  const [message, setMessage] = useState("");
  const profileRead = useReadContract({
    address: contractAddresses.credentialRegistry,
    abi: abis.credentialRegistry,
    functionName: "getPublicProfile",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address) },
  });
  const profile = toPublicProfile(profileRead.data);
  const { data: handle, isLoading, error } = useReadContract({
    address: contractAddresses.credentialRegistry,
    abi: abis.credentialRegistry,
    functionName: "getEncryptedTotalEarned",
    args: address ? [address] : undefined,
    account: address,
    query: { enabled: Boolean(address) },
  });

  async function decrypt() {
    if (!publicClient || !walletClient || !handle) return setMessage("Connect wallet and load an encrypted total first.");
    setMessage("Requesting CoFHE view decryption...");
    try {
      const value = await decryptUint64ForView({ handle, publicClient, walletClient });
      setDecrypted(value);
      setMessage("Decryption complete.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to decrypt total earned.");
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-black">Private Dashboard</h1>
      <p className="mt-3 text-moss">Decrypt your own encrypted total earned from completed credentials.</p>
      {!address ? <p className="mt-4">Connect an injected wallet to continue.</p> : null}
      {isLoading ? <p className="mt-4">Loading encrypted handle...</p> : null}
      {error ? <p className="mt-4 text-red-700">{error.message}</p> : null}
      <section className="mt-6 border-2 border-ink bg-bone p-5 shadow-brutal">
        <p><strong>Completed agreements:</strong> {(profile?.completedAgreements ?? 0n).toString()}</p>
        <p className="mt-3"><strong>Has private credential:</strong> {profile?.hasPrivateCredential ? "Yes" : "No"}</p>
        <p className="break-all"><strong>Encrypted total handle:</strong> {handle ? handle.toString() : "Not loaded"}</p>
        <p className="mt-3"><strong>Decrypted total:</strong> {decrypted === null ? "Hidden" : formatUsdc(decrypted)}</p>
        <button type="button" onClick={decrypt} className="mt-5 border-2 border-ink bg-mint px-5 py-3 font-black shadow-brutal">Decrypt Total Earned</button>
        {message ? <p className="mt-4 break-words text-sm font-semibold text-moss">{message}</p> : null}
      </section>
    </main>
  );
}
