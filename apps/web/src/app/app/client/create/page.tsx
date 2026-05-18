"use client";

import { useState } from "react";
import { isAddress, type Address } from "viem";
import { useAccount, usePublicClient, useWalletClient, useWriteContract } from "wagmi";
import { abis, contractAddresses } from "@/lib/contracts";
import { encryptAmountForAgreement } from "@/lib/cofhe";
import { parseUsdc } from "@/lib/format";
import { unixFromDateInput } from "@/lib/wave1";

export default function CreateAgreementPage() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const { writeContractAsync } = useWriteContract();
  const [freelancer, setFreelancer] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Design");
  const [metadataURI, setMetadataURI] = useState("");
  const [deadline, setDeadline] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    if (!address || !walletClient || !publicClient) return setMessage("Connect an injected wallet first.");
    if (!isAddress(freelancer)) return setMessage("Enter a valid freelancer address.");
    if (freelancer.toLowerCase() === address.toLowerCase()) {
      return setMessage("Connect the client wallet, then enter a different freelancer wallet address.");
    }
    if (parseUsdc(amount) === 0n) return setMessage("Enter a private amount greater than 0.");
    if (!title.trim()) return setMessage("Enter a public title.");

    setPending(true);
    setMessage("Encrypting private amount with CoFHE...");
    try {
      const encryptedAmount = await encryptAmountForAgreement({
        account: address,
        amount: parseUsdc(amount),
        publicClient,
        walletClient,
      });
      setMessage("Submitting agreement transaction...");
      const hash = await writeContractAsync({
        address: contractAddresses.workEscrow,
        abi: abis.workEscrow,
        functionName: "createAgreement",
        args: [freelancer as Address, title, category, metadataURI, unixFromDateInput(deadline), encryptedAmount],
      });
      setMessage(`Agreement submitted: ${hash}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create agreement.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-black">Create Agreement</h1>
      <p className="mt-3 text-moss">Public fields are visible on-chain. The amount is encrypted with CoFHE before calling the escrow.</p>
      <div className="mt-8 grid gap-4 border-2 border-ink bg-bone p-5 shadow-brutal">
        <label className="grid gap-2 font-bold">Freelancer address<input className="border-2 border-ink bg-white p-3" value={freelancer} onChange={(event) => setFreelancer(event.target.value)} /></label>
        <label className="grid gap-2 font-bold">Public title<input className="border-2 border-ink bg-white p-3" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="grid gap-2 font-bold">Public category<input className="border-2 border-ink bg-white p-3" value={category} onChange={(event) => setCategory(event.target.value)} /></label>
        <label className="grid gap-2 font-bold">Public metadata URI<input className="border-2 border-ink bg-white p-3" value={metadataURI} onChange={(event) => setMetadataURI(event.target.value)} /></label>
        <label className="grid gap-2 font-bold">Deadline<input type="date" className="border-2 border-ink bg-white p-3" value={deadline} onChange={(event) => setDeadline(event.target.value)} /></label>
        <label className="grid gap-2 font-bold">Private amount, USDC<input className="border-2 border-ink bg-white p-3" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="1000" /></label>
        <button type="button" disabled={pending} onClick={submit} className="border-2 border-ink bg-mint px-5 py-3 font-black shadow-brutal disabled:opacity-60">{pending ? "Working..." : "Encrypt and Create"}</button>
        {message ? <p className="break-words text-sm font-semibold text-moss">{message}</p> : null}
      </div>
    </main>
  );
}
