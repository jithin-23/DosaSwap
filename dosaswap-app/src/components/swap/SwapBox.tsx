// src/components/swap/SwapBox.tsx
import React, { useEffect, useMemo, useState } from "react";
import TokenSelector, { TokenInfo } from "./TokenSelector";
import SlippageSelector from "./SlippageSelector";
import { useAccount, useWriteContract, useReadContract } from "wagmi";
import { ROUTER_ABI, ERC20_ABI } from "../../contracts/abis";
import { ROUTER_ADDRESS, TOKEN_A, TOKEN_B } from "../../contracts/addresses";
import { Hex, parseUnits } from "viem";

type LocalToken = TokenInfo; // alias for clarity

// Helper: normalize address to lowercase 0x... (Hex)
function normAddr(a: string): Hex {
  return (a || "").toLowerCase() as Hex;
}

// Format bigint token amount to human string (simple, avoids Number overflow)
function formatAmount(value?: bigint, decimals = 18) {
  if (!value) return "0";
  const s = value.toString();
  if (s.length <= decimals) {
    const frac = s.padStart(decimals, "0").replace(/0+$/, "");
    return frac ? `0.${frac}` : "0";
  }
  const intPart = s.slice(0, s.length - decimals);
  const fracPart = s.slice(s.length - decimals).replace(/0+$/, "");
  return fracPart ? `${intPart}.${fracPart}` : intPart;
}

export default function SwapBox() {
  const { address } = useAccount();

  // normalize tokens (addresses in same format)
  const initialTokens: LocalToken[] = [
    {
      address: normAddr(TOKEN_A),
      symbol: "TKA",
      label: "Token A",
      decimals: 18,
    },
    {
      address: normAddr(TOKEN_B),
      symbol: "TKB",
      label: "Token B",
      decimals: 18,
    },
  ];

  const [tokens] = useState<LocalToken[]>(initialTokens);

  const [tokenIn, setTokenIn] = useState<LocalToken>(tokens[0]);
  const [tokenOut, setTokenOut] = useState<LocalToken>(tokens[1]);
  const [amountIn, setAmountIn] = useState("1.0");
  const [slippage, setSlippage] = useState(0.5);
  const [deadlineMinutes, setDeadlineMinutes] = useState(20);
  const [estimatedOutDisplay, setEstimatedOutDisplay] = useState("0");

  // viem expects bigints for amounts
  const amountInWei = useMemo(() => {
    try {
      return parseUnits(amountIn || "0", tokenIn.decimals); // bigint
    } catch {
      return 0n;
    }
  }, [amountIn, tokenIn]);

  // path as Hex[]
  const path = useMemo(
    () => [tokenIn.address as Hex, tokenOut.address as Hex],
    [tokenIn, tokenOut]
  );

  // getAmountsOut(factory, amountIn, path)
  // NOTE: your router ABI expects factory address as first param in earlier conversation,
  // but here we assume router.getAmountsOut(amountIn, path) as you set in frontend ABI.
  // If your router signature is getAmountsOut(factory, amountIn, path), pass FACTORY_ADDRESS first.
  const { data: amountsOut } = useReadContract({
    address: ROUTER_ADDRESS as Hex,
    abi: ROUTER_ABI,
    functionName: "getAmountsOut",
    args: [amountInWei, path as Hex[]],
    query: { enabled: amountInWei > 0n && path.length > 1 },
  });

  // update displayed estimatedOut
  useEffect(() => {
    if (Array.isArray(amountsOut) && amountsOut.length > 0) {
      const out = amountsOut[amountsOut.length - 1] as bigint;
      setEstimatedOutDisplay(formatAmount(out, tokenOut.decimals));
    } else {
      setEstimatedOutDisplay("0");
    }
  }, [amountsOut, tokenOut]);

  // allowance of tokenIn for router
  const { data: allowance } = useReadContract({
    address: tokenIn.address as Hex,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address
      ? ([address as Hex, ROUTER_ADDRESS as Hex] as const)
      : undefined,
    query: { enabled: !!address },
  });

  // write helper
  const { writeContractAsync } = useWriteContract();

  // Approve
  // Approve
  async function doApprove() {
    try {
      const txHash = await writeContractAsync({
        address: tokenIn.address as Hex,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [ROUTER_ADDRESS as Hex, parseUnits("1000000", tokenIn.decimals)],
      });
      console.info("approve txhash", txHash);
      alert("Approval tx sent: " + txHash);
    } catch (e: any) {
      console.error(e);
      alert("Approve failed: " + String(e?.message ?? e));
    }
  }

  // Swap
  async function doSwap() {
    try {
      const currentAllowance = (allowance as bigint) ?? 0n;
      if (currentAllowance < amountInWei) {
        alert("Please approve token first.");
        return;
      }

      const out =
        Array.isArray(amountsOut) && amountsOut.length > 0
          ? (amountsOut[amountsOut.length - 1] as bigint)
          : 0n;
      const slippageBP = BigInt(Math.round(slippage * 100));
      const minOut = out > 0n ? (out * (10000n - slippageBP)) / 10000n : 0n;

      const txHash = await writeContractAsync({
        address: ROUTER_ADDRESS as Hex,
        abi: ROUTER_ABI,
        functionName: "swapExactTokensForTokens",
        args: [
          amountInWei,
          minOut,
          path as Hex[],
          (address as Hex) ??
            ("0x0000000000000000000000000000000000000000" as Hex),
        ],
      });

      console.info("swap txhash", txHash);
      alert("Swap tx sent: " + txHash);
    } catch (e: any) {
      console.error(e);
      alert("Swap failed: " + String(e?.message ?? e));
    }
  }

  // flip tokens
  function flip() {
    setTokenIn((prev) => {
      setTokenOut(prev);
      return tokenOut;
    });
    setEstimatedOutDisplay("0");
  }

  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-5 border">
      <h3 className="text-xl font-bold text-slate-800">Token Swap</h3>
      {/* FROM */}
      <div className="p-4 bg-slate-50 rounded-xl border relative">
        <div className="flex justify-between text-sm text-slate-500 mb-2">
          <span>From</span>
          <span>Balance: -</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <TokenSelector
            selected={tokenIn}
            tokens={tokens.filter((t) => t.address !== tokenOut.address)}
            onSelect={(t) => setTokenIn(t)}
          />
          <input
            className="flex-1 text-right bg-transparent focus:outline-none text-lg font-medium"
            value={amountIn}
            onChange={(e) => setAmountIn(e.target.value)}
            placeholder="0.0"
          />
        </div>
        {/* Show tokenIn address */}
        <div className="text-xs text-slate-400 mt-1 break-all">
          {tokenIn.address}
        </div>

        <button
          onClick={flip}
          className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-white border rounded-full p-2 shadow hover:bg-slate-50"
          title="Flip"
        >
          ⇅
        </button>
      </div>

      {/* TO */}
      <div className="p-4 bg-slate-50 rounded-xl border">
        <div className="flex justify-between text-sm text-slate-500 mb-2">
          <span>To</span>
          <span>Balance: -</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <TokenSelector
            selected={tokenOut}
            tokens={tokens.filter((t) => t.address !== tokenIn.address)}
            onSelect={(t) => setTokenOut(t)}
          />
          <div className="text-right">
            <div className="text-lg font-semibold">{estimatedOutDisplay}</div>
            <div className="text-xs text-slate-500">{tokenOut.symbol}</div>
          </div>
        </div>
        {/* Show tokenOut address */}
        <div className="text-xs text-slate-400 mt-1 break-all">
          {tokenOut.address}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={doApprove}
          className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition"
        >
          Approve
        </button>
        <button
          onClick={doSwap}
          className="flex-1 px-4 py-2.5 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition"
        >
          Swap
        </button>
      </div>
    </div>
  );
}
