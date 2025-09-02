// src/components/swap/TokenSelector.tsx
import React from "react";
import type { Hex } from "viem";

export type TokenInfo = {
  address: Hex;
  symbol: string;
  label?: string;
  decimals: number;
};

type Props = {
  selected: TokenInfo;
  tokens: TokenInfo[];
  onSelect: (t: TokenInfo) => void;
};

export default function TokenSelector({ selected, tokens, onSelect }: Props) {
  // selected.address and tokens[*].address must be same-casing; parent should normalize.
  const selectedValue = selected?.address ?? "";

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 bg-slate-100 rounded flex items-center justify-center text-sm font-semibold">
          {selected.symbol?.[0] ?? "T"}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{selected.symbol}</div>
          <div className="text-xs text-slate-500 truncate" style={{ maxWidth: 160 }}>
            {selected.label ?? selected.address.slice(0, 5)}..
          </div>
        </div>
      </div>

      <div>
        <select
          value={selectedValue}
          onChange={(e) => {
            const val = e.target.value;
            const t = tokens.find((tt) => tt.address === val);
            if (t) onSelect(t);
            else console.warn("TokenSelector: selected value not found:", val);
          }}
          className="p-2 border rounded bg-white"
        >
          {tokens.map((t) => (
            <option value={t.address} key={t.address}>
              {t.symbol}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
