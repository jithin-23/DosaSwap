import React, { useState } from "react";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { MASTERCHEF_ABI } from "../../contracts/abis";
import { MASTERCHEF_ADDRESS } from "../../contracts/addresses";
import { Hex } from "viem";

interface HarvestButtonProps {
  pid: number;
  disabled?: boolean;
}

export default function HarvestButton({ pid, disabled }: HarvestButtonProps) {
  const { writeContractAsync } = useWriteContract();
  const [pendingHash, setPendingHash] = useState<Hex | undefined>();

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash: pendingHash });

  async function doHarvest() {
    try {
      // Deposit 0 to trigger reward harvest
      const hash = await writeContractAsync({
        address: MASTERCHEF_ADDRESS as Hex,
        abi: MASTERCHEF_ABI,
        functionName: "deposit",
        args: [BigInt(pid), 0n],
      });

      setPendingHash(hash);
      alert("Harvest tx sent: " + hash);
    } catch (e: any) {
      console.error(e);
      alert("Harvest failed: " + (e?.shortMessage || e?.message || String(e)));
    }
  }

  return (
    <button
      onClick={doHarvest}
      className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      disabled={disabled || isConfirming}
    >
      {isConfirming ? "Harvesting…" : "Harvest"}
    </button>
  );
}
