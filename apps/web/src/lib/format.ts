import { formatUnits, parseUnits, type Address } from "viem";

export const USDC_DECIMALS = 6;

export function shortAddress(address: Address | string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function parseUsdc(value: string) {
  return parseUnits(value || "0", USDC_DECIMALS);
}

export function formatUsdc(value: bigint) {
  return `${formatUnits(value, USDC_DECIMALS)} USDC`;
}

export function statusLabel(status: number | bigint | undefined) {
  const labels = ["Created", "Accepted", "Funded", "Submitted", "Approved", "Cancelled"];
  return labels[Number(status ?? 0)] ?? "Unknown";
}
