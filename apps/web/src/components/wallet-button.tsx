"use client";

import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { shortAddress } from "@/lib/format";
import { configuredChain } from "@/lib/wallet";

export function WalletButton() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitchPending } = useSwitchChain();
  const injected = connectors[0];

  if (isConnected && address && chainId !== configuredChain.id) {
    return (
      <button
        type="button"
        disabled={isSwitchPending}
        onClick={() => switchChain({ chainId: configuredChain.id })}
        className="border-2 border-ink bg-clay px-3 py-2 font-black shadow-brutal transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSwitchPending ? "Switching" : `Switch to ${configuredChain.name}`}
      </button>
    );
  }

  if (isConnected && address) {
    return (
      <button
        type="button"
        onClick={() => disconnect()}
        className="border-2 border-ink bg-mint px-3 py-2 font-black shadow-brutal transition hover:-translate-y-0.5"
      >
        {shortAddress(address)}
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={!injected || isPending}
      onClick={() => injected && connect({ connector: injected })}
      className="border-2 border-ink bg-mint px-3 py-2 font-black shadow-brutal transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isPending ? "Connecting" : "Connect Wallet"}
    </button>
  );
}
