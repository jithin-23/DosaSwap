import React from "react";
import LiquidityBox from "../components/liquidity/LiquidityBox";
import { TOKEN_A, TOKEN_B, WMATIC } from "../contracts/addresses";
import { Hex } from "viem";

// same type used in swap
type TokenInfo = { address: Hex; symbol: string; decimals: number };

export default function Liquidity() {
  const tokens: TokenInfo[] = [
    { address: TOKEN_A, symbol: "TKNA", decimals: 18 },
    { address: TOKEN_B, symbol: "TKNB", decimals: 18 },
    { address: WMATIC, symbol: "WMATIC", decimals: 18 },
  ];

  return (
    <div className="flex justify-center items-center min-h-screen bg-slate-100 p-6">
      <LiquidityBox tokens={tokens} />
    </div>
  );
}
