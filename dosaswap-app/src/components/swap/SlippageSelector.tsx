// src/components/swap/SlippageSelector.tsx
import React from "react";

const presets = [0.1, 0.5, 1]; // percents

type Props = {
  slippage: number; // percent e.g. 0.5
  setSlippage: (v: number) => void;
};

export default function SlippageSelector({ slippage, setSlippage }: Props) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {presets.map(p => (
          <button
            key={p}
            onClick={() => setSlippage(p)}
            className={`px-3 py-1 rounded ${slippage === p ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            {p}%
          </button>
        ))}
        <input
          type="number"
          min={0}
          step="0.01"
          value={slippage}
          onChange={(e) => setSlippage(Number(e.target.value))}
          className="w-20 px-2 py-1 border rounded"
        />
      </div>
      <div className="text-xs text-slate-500">Slippage tolerance</div>
    </div>
  );
}
