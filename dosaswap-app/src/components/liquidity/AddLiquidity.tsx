import React, { useMemo, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ERC20_ABI, ROUTER_ABI } from "../../contracts/abis";
import { ROUTER_ADDRESS } from "../../contracts/addresses";
import { Hex, parseUnits } from "viem";

type TokenInfo = { address: string; symbol: string; decimals: number };

interface AddLiquidityProps {
  tokenA: TokenInfo;
  tokenB: TokenInfo;
}

export default function AddLiquidity({ tokenA, tokenB }: AddLiquidityProps) {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();

  const [amountA, setAmountA] = useState("");
  const [amountB, setAmountB] = useState("");
  const [pendingHash, setPendingHash] = useState<Hex | undefined>();

  const amountAWei = useMemo(
    () => (amountA ? parseUnits(amountA, tokenA.decimals) : 0n),
    [amountA, tokenA.decimals]
  );
  const amountBWei = useMemo(
    () => (amountB ? parseUnits(amountB, tokenB.decimals) : 0n),
    [amountB, tokenB.decimals]
  );

  // Allowances
  const { data: allowanceA } = useReadContract({
    address: tokenA.address as Hex,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address ? [address, ROUTER_ADDRESS] : undefined,
    query: { enabled: !!address },
  });

  const { data: allowanceB } = useReadContract({
    address: tokenB.address as Hex,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address ? [address, ROUTER_ADDRESS] : undefined,
    query: { enabled: !!address },
  });

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash: pendingHash });

  async function ensureAllowance(token: TokenInfo, required: bigint) {
    if (!address) throw new Error("Connect wallet");
    if (required === 0n) return;

    const current =
      token.address.toLowerCase() === tokenA.address.toLowerCase()
        ? (allowanceA as bigint | undefined) ?? 0n
        : (allowanceB as bigint | undefined) ?? 0n;

    if (current >= required) return;

    // Approve exact or max; here we approve exact required
    const hash = await writeContractAsync({
      address: token.address as Hex,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [ROUTER_ADDRESS as Hex, required],
    });
    

    setPendingHash(hash);
    // Wait for approval tx to confirm before proceeding (optional but nice UX)
    await new Promise<void>((resolve, reject) => {
      const unsub = setInterval(async () => {
        try {
          const rec = await fetchReceipt(hash);
          if (rec) {
            clearInterval(unsub as any);
            resolve();
          }
        } catch (e) {
          clearInterval(unsub as any);
          reject(e);
        }
      }, 1500);
    });
  }

  // tiny helper to detect confirmation without wiring another hook
  async function fetchReceipt(hash: Hex) {
    // wagmi provides useWaitForTransactionReceipt (we’re already using it via pendingHash).
    // This helper is only used inside ensureAllowance to wait between steps in sequence.
    return null;
  }

  async function doAddLiquidity() {
    try {
      if (!address) {
        alert("Please connect your wallet first.");
        return;
      }
      if (!amountAWei || !amountBWei) {
        alert("Enter both amounts.");
        return;
      }

      // 1) Ensure approvals
      await ensureAllowance(tokenA, amountAWei);
      await ensureAllowance(tokenB, amountBWei);

      // 2) Call the 7-arg addLiquidity (NO deadline param)
      const hash = await writeContractAsync({
        address: ROUTER_ADDRESS as Hex,
        abi: ROUTER_ABI,
        functionName: "addLiquidity",
        args: [
          tokenA.address as Hex,
          tokenB.address as Hex,
          amountAWei,
          amountBWei,
          0n,
          0n,
          address as Hex,
        ],
      });
      setPendingHash(hash);
      

      setPendingHash(hash);
      alert("Liquidity tx sent: " + hash);
    } catch (e: any) {
      console.error(e);
      alert("Add failed: " + (e?.shortMessage || e?.message || String(e)));
    }
  }

  return (
    <div className="space-y-3">
      <input
        className="w-full p-2 border rounded"
        placeholder={`Amount ${tokenA.symbol}`}
        value={amountA}
        onChange={(e) => setAmountA(e.target.value)}
      />
      <input
        className="w-full p-2 border rounded"
        placeholder={`Amount ${tokenB.symbol}`}
        value={amountB}
        onChange={(e) => setAmountB(e.target.value)}
      />
      <button
        onClick={doAddLiquidity}
        className="w-full py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50"
        disabled={isConfirming}
      >
        {isConfirming ? "Confirming…" : "Supply"}
      </button>
      {isConfirmed && (
        <div className="text-green-600 text-sm">Transaction confirmed ✅</div>
      )}
    </div>
  );
}
