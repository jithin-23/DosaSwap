import React, { useState } from "react";
import TokenSelector from "../swap/TokenSelector";
import AddLiquidity from "./AddLiquidity";
import RemoveLiquidity from "./RemoveLiquidity";
import PositionPanel from "./PositionPanel";
import { Hex } from "viem";

type TokenInfo = { address: Hex; symbol: string; decimals: number };

interface LiquidityBoxProps {
  tokens: TokenInfo[];
}

export default function LiquidityBox({ tokens }: LiquidityBoxProps) {
  const [tokenA, setTokenA] = useState<TokenInfo>(tokens[0]);
  const [tokenB, setTokenB] = useState<TokenInfo>(tokens[1]);
  const [tab, setTab] = useState<"add" | "remove">("add");

  return (
    <div className="max-w-md mx-auto bg-white shadow-lg rounded-2xl p-6 space-y-4">
      {/* Tabs */}
      <div className="flex gap-3">
        <button
          className={`flex-1 py-2 rounded-lg ${
            tab === "add" ? "bg-indigo-600 text-white" : "bg-slate-100"
          }`}
          onClick={() => setTab("add")}
        >
          Add
        </button>
        <button
          className={`flex-1 py-2 rounded-lg ${
            tab === "remove" ? "bg-indigo-600 text-white" : "bg-slate-100"
          }`}
          onClick={() => setTab("remove")}
        >
          Remove
        </button>
      </div>

      {/* Token selectors */}
      <div className="flex items-center gap-2">
        <TokenSelector selected={tokenA} tokens={tokens} onSelect={setTokenA} />
        <TokenSelector selected={tokenB} tokens={tokens} onSelect={setTokenB} />
      </div>

      {/* Content */}
      {tab === "add" ? (
        <AddLiquidity tokenA={tokenA} tokenB={tokenB} />
      ) : (
        <RemoveLiquidity tokenA={tokenA} tokenB={tokenB} />
      )}

      <PositionPanel tokenA={tokenA} tokenB={tokenB} />
    </div>
  );
}
