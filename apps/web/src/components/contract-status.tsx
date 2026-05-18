import { contractAddresses, contractsConfigured } from "@/lib/contracts";
import { shortAddress } from "@/lib/format";

export function ContractStatus() {
  const configured = contractsConfigured();

  return (
    <section className={`border-2 border-ink p-5 shadow-brutal ${configured ? "bg-mint" : "bg-clay"}`}>
      <h1 className="text-3xl font-black">Contract Status</h1>
      <p className="mt-2 font-semibold">
        {configured
          ? "Contracts are configured from generated deployment exports or environment variables."
          : "Contracts are not configured yet. Deploy contracts or set the public contract address environment variables."}
      </p>
      <div className="mt-4 grid gap-2 text-sm font-mono md:grid-cols-3">
        <span>Escrow: {shortAddress(contractAddresses.workEscrow)}</span>
        <span>Registry: {shortAddress(contractAddresses.credentialRegistry)}</span>
        <span>Payment token: {shortAddress(contractAddresses.mockUSDC)}</span>
      </div>
    </section>
  );
}
