"use client";

import Link from "next/link";
import { use, useState } from "react";
import { keccak256, toBytes } from "viem";
import { useAccount, usePublicClient, useReadContract, useWalletClient, useWriteContract } from "wagmi";
import { abis, contractAddresses } from "@/lib/contracts";
import { decryptUint64ForView, encryptPrivateRating } from "@/lib/cofhe";
import { dateInputFromUnix, toAgreementPublic, toAgreementStatus } from "@/lib/wave1";
import { formatUsdc, parseUsdc, shortAddress, statusLabel } from "@/lib/format";

export default function AgreementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const agreementId = BigInt(id);
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const { writeContractAsync } = useWriteContract();
  const [fundAmount, setFundAmount] = useState("500");
  const [proofUri, setProofUri] = useState("");
  const [rating, setRating] = useState("5");
  const [message, setMessage] = useState("");
  const [decryptedAmount, setDecryptedAmount] = useState<bigint | null>(null);
  const [pending, setPending] = useState(false);

  const publicStatusRead = useReadContract({
    address: contractAddresses.workEscrow,
    abi: abis.workEscrow,
    functionName: "getAgreementPublic",
    args: [agreementId],
  });
  const partyAgreementRead = useReadContract({
    address: contractAddresses.workEscrow,
    abi: abis.workEscrow,
    functionName: "getAgreementForParty",
    args: [agreementId],
    account: address,
    query: { enabled: Boolean(address) },
  });
  const publicStatus = toAgreementStatus(publicStatusRead.data);
  const agreement = toAgreementPublic(partyAgreementRead.data);
  const connectedAddress = address?.toLowerCase();
  const isClient = Boolean(agreement && connectedAddress === agreement.client.toLowerCase());
  const isFreelancer = Boolean(agreement && connectedAddress === agreement.freelancer.toLowerCase());
  const isParty = isClient || isFreelancer;
  const canAccept = Boolean(isFreelancer && agreement?.status === 0);
  const canFund = Boolean(isClient && agreement?.status === 1);
  const canSubmit = Boolean(isFreelancer && agreement?.status === 2);
  const canApprove = Boolean(isClient && agreement?.status === 3);

  async function run(label: string, action: () => Promise<`0x${string}`>) {
    setPending(true);
    setMessage(`${label}...`);
    try {
      const hash = await action();
      if (publicClient) {
        setMessage(`${label} submitted: ${hash}. Waiting for confirmation...`);
        await publicClient.waitForTransactionReceipt({ hash });
        await Promise.all([publicStatusRead.refetch(), partyAgreementRead.refetch()]);
        setMessage(`${label} confirmed: ${hash}`);
      } else {
        setMessage(`${label} submitted: ${hash}`);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : `Failed to ${label.toLowerCase()}.`);
    } finally {
      setPending(false);
    }
  }

  async function approve() {
    if (!address || !publicClient || !walletClient) return setMessage("Connect wallet before approving.");
    setPending(true);
    setMessage("Encrypting private rating with CoFHE...");
    try {
      const encryptedRating = await encryptPrivateRating({ account: address, rating: BigInt(rating || "0"), publicClient, walletClient });
      const hash = await writeContractAsync({
        address: contractAddresses.workEscrow,
        abi: abis.workEscrow,
        functionName: "approveWork",
        args: [agreementId, encryptedRating],
      });
      if (publicClient) {
        setMessage(`Approval submitted: ${hash}. Waiting for confirmation...`);
        await publicClient.waitForTransactionReceipt({ hash });
        await Promise.all([publicStatusRead.refetch(), partyAgreementRead.refetch()]);
        setMessage(`Approval confirmed: ${hash}`);
      } else {
        setMessage(`Approval submitted: ${hash}`);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to approve work.");
    } finally {
      setPending(false);
    }
  }

  async function decryptAgreementAmount() {
    if (!address || !publicClient || !walletClient) return setMessage("Connect the client or freelancer wallet first.");
    setPending(true);
    setMessage("Reading permitted encrypted amount and requesting CoFHE view decryption...");
    try {
      const handle = await publicClient.readContract({
        address: contractAddresses.workEscrow,
        abi: abis.workEscrow,
        functionName: "getEncryptedAmount",
        args: [agreementId],
        account: address,
      });
      const value = await decryptUint64ForView({ handle, publicClient, walletClient });
      setDecryptedAmount(value);
      setMessage("Agreement amount decrypted for permitted wallet.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to decrypt agreement amount.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-black">Agreement #{id}</h1>
        {agreement?.freelancer ? <Link href={`/app/profile/${agreement.freelancer}`} className="font-bold underline">Freelancer profile</Link> : null}
      </div>
      {publicStatusRead.isLoading ? <p className="mt-4">Loading agreement status...</p> : null}
      {publicStatusRead.error ? <p className="mt-4 text-red-700">{publicStatusRead.error.message}</p> : null}
      {publicStatus && !agreement ? (
        <section className="mt-6 border-2 border-ink bg-bone p-5 shadow-brutal">
          <p><strong>Status:</strong> {statusLabel(publicStatus.status)}</p>
          <p className="mt-2"><strong>Credential issued:</strong> {publicStatus.credentialIssued ? "Yes" : "No"}</p>
          <p className="mt-3 text-moss">Public viewers only see status. Connect as the client or assigned freelancer to view party details and decrypt the private milestone amount.</p>
        </section>
      ) : null}
      {partyAgreementRead.error && address ? <p className="mt-4 text-red-700">Party detail unavailable: {partyAgreementRead.error.message}</p> : null}
      {agreement ? (
        <section className="mt-6 grid gap-4 border-2 border-ink bg-bone p-5 shadow-brutal md:grid-cols-2">
          <p><strong>Title:</strong> {agreement.publicTitle}</p>
          <p><strong>Category:</strong> {agreement.publicCategory}</p>
          <p><strong>Status:</strong> {statusLabel(agreement.status)}</p>
          <p><strong>Deadline:</strong> {dateInputFromUnix(agreement.deadline)}</p>
          <p><strong>Client:</strong> {shortAddress(agreement.client)}</p>
          <p><strong>Freelancer:</strong> {shortAddress(agreement.freelancer)}</p>
          <p><strong>Public escrow:</strong> {formatUsdc(agreement.publicEscrowAmount)}</p>
          <p><strong>Credential issued:</strong> {agreement.credentialIssued ? "Yes" : "No"}</p>
          <p><strong>Private milestone:</strong> {decryptedAmount === null ? "Hidden from public" : formatUsdc(decryptedAmount)}</p>
          <p><strong>Metadata:</strong> {agreement.publicMetadataURI || "None"}</p>
          <p><strong>Work proof:</strong> {agreement.workProofURI || "Not submitted"}</p>
          <p className="break-all"><strong>Proof hash:</strong> {agreement.workProofHash}</p>
        </section>
      ) : null}

      {agreement?.status === 4 ? (
        <section className="mt-6 border-2 border-ink bg-mint p-5 shadow-brutal">
          <h2 className="text-2xl font-black">Agreement complete</h2>
          <p className="mt-2 font-semibold text-moss">
            Agreement #{id} is approved and credentialed. Decrypt the milestone amount here, then open the freelancer private dashboard to decrypt total earned.
          </p>
        </section>
      ) : null}

      {agreement ? <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="border-2 border-ink bg-bone p-5 shadow-brutal md:col-span-2">
          <h2 className="text-2xl font-black">Private Amount</h2>
          <p className="mt-2 text-moss">Only the client or assigned freelancer can read and decrypt the encrypted milestone amount.</p>
          <button disabled={pending || !isParty} onClick={decryptAgreementAmount} className="mt-4 border-2 border-ink bg-mint px-4 py-2 font-black shadow-brutal disabled:opacity-60">Decrypt Milestone Amount</button>
        </div>
        <div className="border-2 border-ink bg-mint p-5 shadow-brutal">
          <h2 className="text-2xl font-black">Freelancer</h2>
          <p className="mt-2 text-sm font-semibold text-moss">Freelancer actions unlock only when this agreement is at the matching status.</p>
          <button disabled={pending || !canAccept} onClick={() => run("Accept agreement", () => writeContractAsync({ address: contractAddresses.workEscrow, abi: abis.workEscrow, functionName: "acceptAgreement", args: [agreementId] }))} className="mt-4 border-2 border-ink bg-bone px-4 py-2 font-black shadow-brutal disabled:opacity-60">Accept</button>
          <label className="mt-5 grid gap-2 font-bold">Work proof URI<input className="border-2 border-ink bg-white p-3" value={proofUri} onChange={(event) => setProofUri(event.target.value)} /></label>
          <button disabled={pending || !canSubmit} onClick={() => run("Submit work", () => writeContractAsync({ address: contractAddresses.workEscrow, abi: abis.workEscrow, functionName: "submitWork", args: [agreementId, proofUri, keccak256(toBytes(proofUri || id))] }))} className="mt-4 border-2 border-ink bg-bone px-4 py-2 font-black shadow-brutal disabled:opacity-60">Submit Work</button>
        </div>
        <div className="border-2 border-ink bg-clay p-5 shadow-brutal">
          <h2 className="text-2xl font-black">Client</h2>
          <p className="mt-2 text-sm font-semibold text-moss">Client actions unlock only when this agreement is at the matching status.</p>
          <label className="mt-4 grid gap-2 font-bold">Public escrow amount, USDC<input className="border-2 border-ink bg-white p-3" value={fundAmount} onChange={(event) => setFundAmount(event.target.value)} /></label>
          <div className="mt-4 flex flex-wrap gap-3">
            <button disabled={pending || !canFund} onClick={() => run("Approve USDC", () => writeContractAsync({ address: contractAddresses.mockUSDC, abi: abis.mockUSDC, functionName: "approve", args: [contractAddresses.workEscrow, parseUsdc(fundAmount)] }))} className="border-2 border-ink bg-bone px-4 py-2 font-black shadow-brutal disabled:opacity-60">Approve USDC</button>
            <button disabled={pending || !canFund} onClick={() => run("Fund agreement", () => writeContractAsync({ address: contractAddresses.workEscrow, abi: abis.workEscrow, functionName: "fundAgreement", args: [agreementId, parseUsdc(fundAmount)] }))} className="border-2 border-ink bg-bone px-4 py-2 font-black shadow-brutal disabled:opacity-60">Fund</button>
          </div>
          <label className="mt-5 grid gap-2 font-bold">Private rating<input className="border-2 border-ink bg-white p-3" value={rating} onChange={(event) => setRating(event.target.value)} /></label>
          <button disabled={pending || !canApprove} onClick={approve} className="mt-4 border-2 border-ink bg-bone px-4 py-2 font-black shadow-brutal disabled:opacity-60">Encrypt Rating and Approve</button>
        </div>
      </section> : null}
      {message ? <p className="mt-5 break-words text-sm font-semibold text-moss">{message}</p> : null}
    </main>
  );
}
