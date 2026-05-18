"use client";

import { Encryptable, FheTypes, type EncryptedUint32Input, type EncryptedUint64Input } from "@cofhe/sdk";
import { WagmiAdapter } from "@cofhe/sdk/adapters";
import { getChainById, sepolia } from "@cofhe/sdk/chains";
import { createCofheClient, createCofheConfig } from "@cofhe/sdk/web";
import type { Address, Hex, PublicClient, WalletClient } from "viem";

export type EncryptedContractInput = {
  ctHash: bigint;
  securityZone: number;
  utype: number;
  signature: Hex;
};

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "11155111");
const configuredCofheChain = getChainById(chainId) ?? sepolia;

const cofheConfig = createCofheConfig({
  supportedChains: [configuredCofheChain],
  useWorkers: true,
});

const cofheClient = createCofheClient(cofheConfig);

async function connectCofhe(publicClient: PublicClient, walletClient: WalletClient) {
  const adapted = await WagmiAdapter(walletClient as never, publicClient as never);
  await cofheClient.connect(adapted.publicClient as never, adapted.walletClient as never);
}

function normalizeHandle(handle: bigint | Hex) {
  return typeof handle === "bigint" ? handle : BigInt(handle);
}

function forContract(input: EncryptedUint64Input | EncryptedUint32Input): EncryptedContractInput {
  return {
    ctHash: input.ctHash,
    securityZone: input.securityZone,
    utype: input.utype,
    signature: input.signature as Hex,
  };
}

export async function encryptAmountForAgreement(params: {
  account: Address;
  amount: bigint;
  publicClient: PublicClient;
  walletClient: WalletClient;
}) {
  await connectCofhe(params.publicClient, params.walletClient);
  const [encrypted] = await cofheClient
    .encryptInputs([Encryptable.uint64(params.amount)])
    .setAccount(params.account)
    .setChainId(chainId)
    .execute();

  return forContract(encrypted as EncryptedUint64Input);
}

export async function encryptPrivateRating(params: {
  account: Address;
  rating: bigint;
  publicClient: PublicClient;
  walletClient: WalletClient;
}) {
  await connectCofhe(params.publicClient, params.walletClient);
  const [encrypted] = await cofheClient
    .encryptInputs([Encryptable.uint32(params.rating)])
    .setAccount(params.account)
    .setChainId(chainId)
    .execute();

  return forContract(encrypted as EncryptedUint32Input);
}

export async function decryptUint64ForView(params: {
  handle: bigint | Hex;
  publicClient: PublicClient;
  walletClient: WalletClient;
}) {
  await connectCofhe(params.publicClient, params.walletClient);
  await cofheClient.permits.getOrCreateSelfPermit();
  return cofheClient.decryptForView(normalizeHandle(params.handle), FheTypes.Uint64).withPermit().execute();
}
