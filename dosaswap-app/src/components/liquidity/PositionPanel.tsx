import React from "react";

type TokenInfo = { address: string; symbol: string; decimals: number };

interface PositionPanelProps {
  tokenA: TokenInfo;
  tokenB: TokenInfo;
}

export default function PositionPanel({ tokenA, tokenB }: PositionPanelProps) {
  // TODO: fetch real data using factory.getPair → pair.balanceOf, totalSupply, getReserves
  const lpTokens = "--";
  const pooledA = "--";
  const pooledB = "--";
  const share = "--";

  return (
    <div className="p-3 border rounded-lg bg-slate-50 text-sm">
      <div>Your LP Tokens: {lpTokens}</div>
      <div>Pooled {tokenA.symbol}: {pooledA}</div>
      <div>Pooled {tokenB.symbol}: {pooledB}</div>
      <div>Share of Pool: {share}%</div>
    </div>
  );
}
