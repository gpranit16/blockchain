import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function shortenAddress(address: string, size = 4): string {
  if (!address) return "-";
  return `${address.slice(0, size + 2)}...${address.slice(-size)}`;
}

export function formatCredits(value: bigint | number | string): string {
  const numeric = typeof value === "bigint" ? Number(value) : Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(numeric) ? numeric : 0);
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(Number.isFinite(value) ? value : 0);
}

export function creditToCo2Tonnes(credits: number): number {
  return credits / 1000;
}
