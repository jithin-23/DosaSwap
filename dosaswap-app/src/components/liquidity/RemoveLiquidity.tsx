import React, { useState } from "react";
import { useAccount, useWriteContract, useReadContract } from "wagmi";
import { ERC20_ABI, ROUTER_ABI, FACTORY_ABI } from "../../contracts/abis";
import { ROUTER_ADDRESS, FACTORY_ADDRESS } from "../../contracts/addresses";
import { Hex, parseUnits } from "viem";

type TokenInfo = { address: string; symbol: string; decimals: number };

interface RemoveLiquidityProps {
  tokenA: TokenInfo;
  tokenB: TokenInfo;
}

export default function RemoveLiquidity({ tokenA, tokenB }: RemoveLiquidityProps) {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const [liquidity, setLiquidity] = useState("");
  const [pendingHash, setPendingHash] = useState<Hex | undefined>();

  // Read the pair address from the factory
  const { data: pairAddr } = useReadContract({
    address: FACTORY_ADDRESS as Hex,
    abi: FACTORY_ABI,
    functionName: "getPair",
    args: [tokenA.address as Hex, tokenB.address as Hex],
  });

  async function ensureApproval(lpToken: string, amount: bigint) {
    if (!address) throw new Error("Connect wallet");

    // Check allowance (should use useReadContract too, simplified here)
    // In real wagmi: useReadContract with ERC20.allowance(owner, spender)
    // For quick flow: just optimistically approve
    const hash = await writeContractAsync({
      address: lpToken as Hex,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [ROUTER_ADDRESS as Hex, amount],
    });
    setPendingHash(hash);
  }

  async function doRemoveLiquidity() {
    try {
      if (!address) return alert("Connect wallet");
      if (!liquidity) return alert("Enter LP amount");
      if (!pairAddr || pairAddr === "0x0000000000000000000000000000000000000000")
        return alert("Pair does not exist");

      const amount = parseUnits(liquidity, 18);

      // 1) Ensure router has approval to spend LP tokens
      await ensureApproval(pairAddr as string, amount);

      // 2) Call removeLiquidity
      const hash = await writeContractAsync({
        address: ROUTER_ADDRESS as Hex,
        abi: ROUTER_ABI,
        functionName: "removeLiquidity",
        args: [
          tokenA.address as Hex,
          tokenB.address as Hex,
          amount,
          0n, // minA
          0n, // minB
          address as Hex
        ],
      });

      setPendingHash(hash);
      alert("Remove liquidity tx sent: " + hash);
    } catch (e: any) {
      alert("Remove failed: " + (e?.shortMessage || e?.message || String(e)));
    }
  }

  return (
    <div className="space-y-3">
      <input
        className="w-full p-2 border rounded"
        placeholder="Liquidity amount"
        value={liquidity}
        onChange={(e) => setLiquidity(e.target.value)}
      />
      <button
        onClick={doRemoveLiquidity}
        className="w-full py-2 bg-orange-500 text-white rounded-lg disabled:opacity-50"
        disabled={!liquidity || !address}
      >
        Remove
      </button>
    </div>
  );
}
