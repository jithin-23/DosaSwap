import React, { useState } from "react";
import { useAccount, useReadContract } from "wagmi";
import { MASTERCHEF_ABI, ERC20_ABI } from "../../contracts/abis";
import { MASTERCHEF_ADDRESS, VADA_ADDRESS } from "../../contracts/addresses";
import { Hex, formatUnits } from "viem";
import StakeModal from "./StakeModal";
import HarvestButton from "./HarvestButton";

interface FarmPool {
  pid: number;
  lpTokenAddress: string;
  token0Symbol: string;
  token1Symbol: string;
  lpSymbol: string;
}

interface FarmCardProps {
  pool: FarmPool;
}

export default function FarmCard({ pool }: FarmCardProps) {
  const { address } = useAccount();
  const [showStakeModal, setShowStakeModal] = useState(false);

  // Get user info
  const { data: userInfo } = useReadContract({
    address: MASTERCHEF_ADDRESS as Hex,
    abi: MASTERCHEF_ABI,
    functionName: "userInfo",
    args: [BigInt(pool.pid), address as Hex],
    query: { enabled: !!address },
  });

  const { data: vadaBalance } = useReadContract({
    address: VADA_ADDRESS as Hex,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [address as Hex],
    query: { enabled: !!address },
  })

  // Get pending rewards
  const { data: pendingVada } = useReadContract({
    address: MASTERCHEF_ADDRESS as Hex,
    abi: MASTERCHEF_ABI,
    functionName: "pendingVada",
    args: [BigInt(pool.pid), address as Hex],
    query: { enabled: !!address, refetchInterval: 5000 }, // Auto-refresh every 5s
  });

  // Get LP token balance
  const { data: lpBalance } = useReadContract({
    address: pool.lpTokenAddress as Hex,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [address as Hex],
    query: { enabled: !!address },
  });

  const stakedAmount =
    userInfo && Array.isArray(userInfo)
      ? formatUnits(userInfo[0] as bigint, 18)
      : "0";
  const pendingRewards = pendingVada
    ? formatUnits(pendingVada as bigint, 18)
    : "0";
  const walletBalance = lpBalance ? formatUnits(lpBalance as bigint, 18) : "0";
  const vadaBalances = vadaBalance ? formatUnits(vadaBalance as bigint, 18) : "0";


  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">
            {pool.token0Symbol}-{pool.token1Symbol}
          </h3>
          <p className="text-sm text-gray-500">Stake {pool.lpSymbol}</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">APR</div>
          <div className="font-semibold">---%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <div className="text-sm text-gray-500">Staked</div>
          <div className="font-semibold">
            {parseFloat(stakedAmount).toFixed(4)} LP
          </div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Earned</div>
          <div className="font-semibold text-green-600">
            {parseFloat(pendingRewards).toFixed(4)} VADA
          </div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Wallet</div>
          <div className="font-semibold">
            {parseFloat(walletBalance).toFixed(4)} LP <p></p>
            {parseFloat(vadaBalances).toFixed(4)} Vada
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setShowStakeModal(true)}
          className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
        >
          {parseFloat(stakedAmount) > 0 ? "Manage" : "Stake"}
        </button>
        <HarvestButton
          pid={pool.pid}
          disabled={parseFloat(pendingRewards) <= 0}
        />
      </div>

      {showStakeModal && (
        <StakeModal pool={pool} onClose={() => setShowStakeModal(false)} />
      )}
    </div>
  );
}
