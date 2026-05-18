import type { Address, Hex } from "viem";

export type AgreementPublic = {
  id: bigint;
  client: Address;
  freelancer: Address;
  status: number;
  publicTitle: string;
  publicCategory: string;
  publicMetadataURI: string;
  createdAt: bigint;
  deadline: bigint;
  workProofURI: string;
  workProofHash: Hex;
  credentialIssued: boolean;
  publicEscrowAmount: bigint;
};

export type AgreementPublicStatus = {
  id: bigint;
  status: number;
  credentialIssued: boolean;
};

export function toAgreementStatus(value: unknown): AgreementPublicStatus | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown> & readonly unknown[];

  return {
    id: BigInt((record.id ?? record[0] ?? 0) as bigint | number | string),
    status: Number(record.status ?? record[1] ?? 0),
    credentialIssued: Boolean(record.credentialIssued ?? record[2] ?? false),
  };
}

export function toAgreementPublic(value: unknown): AgreementPublic | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown> & readonly unknown[];

  return {
    id: BigInt((record.id ?? record[0] ?? 0) as bigint | number | string),
    client: (record.client ?? record[1]) as Address,
    freelancer: (record.freelancer ?? record[2]) as Address,
    status: Number(record.status ?? record[3] ?? 0),
    publicTitle: String(record.publicTitle ?? record[4] ?? "Untitled agreement"),
    publicCategory: String(record.publicCategory ?? record[5] ?? "General"),
    publicMetadataURI: String(record.publicMetadataURI ?? record[6] ?? ""),
    createdAt: BigInt((record.createdAt ?? record[7] ?? 0) as bigint | number | string),
    deadline: BigInt((record.deadline ?? record[8] ?? 0) as bigint | number | string),
    workProofURI: String(record.workProofURI ?? record[9] ?? ""),
    workProofHash: (record.workProofHash ?? record[10] ?? "0x0000000000000000000000000000000000000000000000000000000000000000") as Hex,
    credentialIssued: Boolean(record.credentialIssued ?? record[11] ?? false),
    publicEscrowAmount: BigInt((record.publicEscrowAmount ?? record[12] ?? 0) as bigint | number | string),
  };
}

export type PublicProfile = {
  completedAgreements: bigint;
  exists: boolean;
  hasPrivateCredential: boolean;
};

export function toPublicProfile(value: unknown): PublicProfile | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown> & readonly unknown[];

  return {
    completedAgreements: BigInt((record.completedAgreements ?? record[0] ?? 0) as bigint | number | string),
    exists: Boolean(record.exists ?? record[1] ?? false),
    hasPrivateCredential: Boolean(record.hasPrivateCredential ?? record[2] ?? false),
  };
}

export function unixFromDateInput(value: string) {
  if (!value) return 0n;
  return BigInt(Math.floor(new Date(value).getTime() / 1000));
}

export function dateInputFromUnix(value: bigint) {
  if (!value) return "Not set";
  return new Date(Number(value) * 1000).toLocaleDateString();
}
