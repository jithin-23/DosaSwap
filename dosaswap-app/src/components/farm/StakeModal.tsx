import React, { useMemo, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ERC20_ABI, MASTERCHEF_ABI } from "../../contracts/abis";
import { MASTERCHEF_ADDRESS } from "../../contracts/addresses";
import { Hex, parseUnits, formatUnits } from "viem";

interface FarmPool {
  pid: number;
  lpTokenAddress: string;
  token0Symbol: string;
  token1Symbol: string;
  lpSymbol: string;
}

interface StakeModalProps {
  pool: FarmPool;
  onClose: () => void;
}

export default function StakeModal({ pool, onClose }: StakeModalProps) {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();

  const [activeTab, setActiveTab] = useState<"stake" | "unstake">("stake");
  const [amount, setAmount] = useState("");
  const [pendingHash, setPendingHash] = useState<Hex | undefined>();

  const amountWei = useMemo(
    () => (amount ? parseUnits(amount, 18) : 0n), // Assuming 18 decimals for LP tokens
    [amount]
  );

  // Get user info
  const { data: userInfo } = useReadContract({
    address: MASTERCHEF_ADDRESS as Hex,
    abi: MASTERCHEF_ABI,
    functionName: "userInfo",
    args: [BigInt(pool.pid), address as Hex],
    query: { enabled: !!address },
  });

  // Get LP token balance
  const { data: lpBalance } = useReadContract({
    address: pool.lpTokenAddress as Hex,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [address as Hex],
    query: { enabled: !!address },
  });

  // Get allowance
  const { data: allowance } = useReadContract({
    address: pool.lpTokenAddress as Hex,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address ? [address, MASTERCHEF_ADDRESS] : undefined,
    query: { enabled: !!address },
  });

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash: pendingHash });

    const stakedAmount = userInfo && Array.isArray(userInfo) 
    ? formatUnits(userInfo[0] as bigint, 18) 
    : "0";  const walletBalance = lpBalance ? formatUnits(lpBalance as bigint, 18) : "0";

  async function ensureAllowance(required: bigint) {
    if (!address) throw new Error("Connect wallet");
    if (required === 0n) return;

    const current = (allowance as bigint | undefined) ?? 0n;
    if (current >= required) return;

    const hash = await writeContractAsync({
      address: pool.lpTokenAddress as Hex,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [MASTERCHEF_ADDRESS as Hex, required],
    });
    
    setPendingHash(hash);
  }

  async function doStake() {
    try {
      if (!address) {
        alert("Please connect your wallet first.");
        return;
      }
      if (!amountWei) {
        alert("Enter amount.");
        return;
      }

      // Ensure approval
      await ensureAllowance(amountWei);

      // Stake
      const hash = await writeContractAsync({
        address: MASTERCHEF_ADDRESS as Hex,
        abi: MASTERCHEF_ABI,
        functionName: "deposit",
        args: [BigInt(pool.pid), amountWei],
      });

      setPendingHash(hash);
      alert("Stake tx sent: " + hash);
    } catch (e: any) {
      console.error(e);
      alert("Stake failed: " + (e?.shortMessage || e?.message || String(e)));
    }
  }

  async function doUnstake() {
    try {
      if (!address) {
        alert("Please connect your wallet first.");
        return;
      }
      if (!amountWei) {
        alert("Enter amount.");
        return;
      }

      const hash = await writeContractAsync({
        address: MASTERCHEF_ADDRESS as Hex,
        abi: MASTERCHEF_ABI,
        functionName: "withdraw",
        args: [BigInt(pool.pid), amountWei],
      });

      setPendingHash(hash);
      alert("Unstake tx sent: " + hash);
    } catch (e: any) {
      console.error(e);
      alert("Unstake failed: " + (e?.shortMessage || e?.message || String(e)));
    }
  }

  const maxAmount = activeTab === "stake" ? walletBalance : stakedAmount;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">
            {pool.token0Symbol}-{pool.token1Symbol} Pool
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        {/* Tab buttons */}
        <div className="flex mb-4 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab("stake")}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === "stake"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Stake
          </button>
          <button
            onClick={() => setActiveTab("unstake")}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === "unstake"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Unstake
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm text-gray-500 mb-2">
              <span>Amount</span>
              <span>
                Available: {parseFloat(maxAmount).toFixed(4)} LP
              </span>
            </div>
            <div className="flex">
              <input
                className="flex-1 p-3 border rounded-l-lg"
                placeholder="0.0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <button
                onClick={() => setAmount(maxAmount)}
                className="px-4 py-3 bg-gray-100 border border-l-0 rounded-r-lg text-sm font-medium hover:bg-gray-200 transition-colors"
              >
                MAX
              </button>
            </div>
          </div>

          <button
            onClick={activeTab === "stake" ? doStake : doUnstake}
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium disabled:opacity-50 hover:bg-indigo-700 transition-colors"
            disabled={isConfirming || !amount}
          >
            {isConfirming 
              ? "Confirming…" 
              : activeTab === "stake" 
                ? "Stake LP Tokens" 
                : "Unstake LP Tokens"
            }
          </button>

          {isConfirmed && (
            <div className="text-green-600 text-sm text-center">
              Transaction confirmed ✅
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
