"use client";

import Link from "next/link";
import { useState } from "react";
import { isAddress } from "viem";

export default function VerifyPage() {
  const [address, setAddress] = useState("");
  const valid = isAddress(address);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-black">Verify Credential</h1>
      <section className="mt-6 border-2 border-ink bg-bone p-5 shadow-brutal">
        <p className="text-lg font-semibold">Enter a freelancer address to view public credential status.</p>
        <p className="mt-3 text-moss">Public verification shows completed work count and credential presence. Private earnings require the freelancer wallet.</p>
        <label className="mt-5 grid gap-2 font-bold">
          Freelancer address
          <input className="border-2 border-ink bg-white p-3" value={address} onChange={(event) => setAddress(event.target.value)} />
        </label>
        {address && !valid ? <p className="mt-3 text-red-700">Enter a valid EVM address.</p> : null}
        <Link
          href={valid ? `/app/profile/${address}` : "/app/verify"}
          className={`mt-5 inline-block border-2 border-ink px-5 py-3 font-black shadow-brutal ${valid ? "bg-mint" : "pointer-events-none bg-clay opacity-60"}`}
        >
          Open Public Profile
        </Link>
      </section>
    </main>
  );
}
