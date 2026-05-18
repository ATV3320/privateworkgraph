"use client";

import { createConfig, http, injected } from "wagmi";
import { defineChain } from "viem";

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "11155111");
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";

export const configuredChain = defineChain({
  id: chainId,
  name: chainId === 11155111 ? "Sepolia Testnet" : "Configured Chain",
  nativeCurrency: {
    decimals: 18,
    name: "Ether",
    symbol: "ETH",
  },
  rpcUrls: {
    default: { http: [rpcUrl] },
  },
});

export const wagmiConfig = createConfig({
  chains: [configuredChain],
  connectors: [injected({ shimDisconnect: true })],
  transports: {
    [configuredChain.id]: http(rpcUrl),
  },
  ssr: true,
});
