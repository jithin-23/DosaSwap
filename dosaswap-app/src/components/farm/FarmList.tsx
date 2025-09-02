import React from "react";
import { useReadContract } from "wagmi";
import { MASTERCHEF_ABI, FACTORY_ABI } from "../../contracts/abis";
import { MASTERCHEF_ADDRESS, FACTORY_ADDRESS, TOKEN_A, TOKEN_B } from "../../contracts/addresses";
import FarmCard from "./FarmCard";
import { Hex } from "viem";

const FARM_POOLS = [
  {
    pid: 0,
    token0Address: TOKEN_A,
    token1Address: TOKEN_B,
    token0Symbol: "TKA",
    token1Symbol: "TKB",
    lpSymbol: "TKA-TKB LP",
  },
  // Add more pools here
];

export default function FarmList() {
  return (
    <div className="space-y-6">
      {FARM_POOLS.map((pool) => (
        <FarmCardWithLP key={pool.pid} pool={pool} />
      ))}
    </div>
  );
}

// Individual component for each farm pool that resolves LP address
function FarmCardWithLP({ pool }: { pool: typeof FARM_POOLS[0] }) {
  // Get LP token address from Factory contract using useReadContract
  const { data: lpTokenAddress, isLoading, error } = useReadContract({
    address: FACTORY_ADDRESS as Hex,
    abi: FACTORY_ABI,
    functionName: "getPair",
    args: [pool.token0Address as Hex, pool.token1Address as Hex],
  });

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
        <div className="h-6 bg-gray-200 rounded w-1/2"></div>
      </div>
    );
  }

  // Error state
  if (error) {
    console.log(error)
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm text-center">
        <p className="text-red-500">
          Error loading {pool.token0Symbol}-{pool.token1Symbol} pool
        </p>
      </div>
    );
  }

  // No LP token found
  if (!lpTokenAddress || lpTokenAddress === "0x0000000000000000000000000000000000000000") {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm text-center">
        <p className="text-gray-500">
          No liquidity pool found for {pool.token0Symbol}-{pool.token1Symbol}
        </p>
      </div>
    );
  }

  // Success - render the farm card with LP address
  const poolWithLP = {
    ...pool,
    lpTokenAddress: lpTokenAddress as string,
  };

  return <FarmCard pool={poolWithLP} />;
}
