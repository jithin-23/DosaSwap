// src/utils/format.ts
import { formatUnits, parseUnits } from "ethers";

export function toWei(value: string, decimals = 18) {
  try { return parseUnits(value || "0", decimals); } catch { return parseUnits("0", decimals); }
}
export function fromWei(value: any, decimals = 18) {
  try { return formatUnits(value || 0, decimals); } catch { return "0"; }
}
export function percent(x: number) { return `${(x * 100).toFixed(2)}%`; }
