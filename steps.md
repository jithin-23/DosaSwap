Great — let’s build this step-by-step. I’ll walk you through creating a **Vite + React + TypeScript** frontend, wire up **wagmi + RainbowKit** for wallet connection (BSC Testnet), add Tailwind, and scaffold the minimal components/hooks the frontend needs to interact with your contracts (Pair, TokenA, TokenB, Router). I’ll give you the exact commands and the code for every file to drop into your project.

I’ll assume:

* You have Node.js (16+) and npm installed.
* You have ABIs compiled by Foundry available (copy them into the frontend later — I’ll show where).
* You’ll update `src/contracts/addresses.ts` with real addresses after deployment.

---

## Step 0 — Create project & install deps

Open a terminal and run:

```bash
# create a new vite + react + typescript app
npm create vite@latest dosa-ui -- --template react-ts
cd dosa-ui

# install runtime deps
npm install wagmi viem ethers @rainbow-me/rainbowkit

# install Tailwind CSS (and init)
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

---

## Step 1 — Tailwind setup

Replace `tailwind.config.cjs` (or `tailwind.config.js` depending on template) content with:

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
```

Replace `src/index.css` with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* small layout helpers */
body { @apply bg-gray-50 text-gray-900; }
```

---

## Step 2 — TypeScript config tweak (for JSON ABI imports)

Open `tsconfig.json` and ensure these compiler options exist (Vite template usually already does; if not, add):

```json
{
  "compilerOptions": {
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "module": "esnext",
    "target": "es2019",
    ...
  }
}
```

`resolveJsonModule: true` lets us import ABIs as JSON.

---

## Step 3 — Add wagmi + rainbowkit config

Create `src/wagmi.ts`:

```ts
// src/wagmi.ts
import { configureChains, createClient } from "wagmi";
import { jsonRpcProvider } from "wagmi/providers/jsonRpc";
import { getDefaultWallets } from "@rainbow-me/rainbowkit";
import { Chain } from "wagmi";

// BSC Testnet chain config
export const bscTestnet: Chain = {
  id: 97,
  name: "BSC Testnet",
  network: "bsc-testnet",
  nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://data-seed-prebsc-1-s1.binance.org:8545/"] },
    public: { http: ["https://data-seed-prebsc-1-s1.binance.org:8545/"] },
  },
  testnet: true,
};

const { chains, provider, webSocketProvider } = configureChains(
  [bscTestnet],
  [
    jsonRpcProvider({
      rpc: (chain) => ({ http: chain.rpcUrls.default.http[0] }),
    }),
  ]
);

const { connectors } = getDefaultWallets({
  appName: "DosaSwap UI",
  chains,
});

export const wagmiClient = createClient({
  autoConnect: true,
  connectors,
  provider,
  webSocketProvider,
});

export { chains };
```

---

## Step 4 — Entrypoint (`main.tsx`)

Replace `src/main.tsx` with:

```tsx
// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { WagmiConfig } from "wagmi";
import { wagmiClient, chains } from "./wagmi";
import { RainbowKitProvider } from "@rainbow-me/rainbowkit";
import "@rainbow-me/rainbowkit/styles.css";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <WagmiConfig client={wagmiClient}>
      <RainbowKitProvider chains={chains}>
        <App />
      </RainbowKitProvider>
    </WagmiConfig>
  </React.StrictMode>
);
```

---

## Step 5 — Add contract addresses placeholder

Create `src/contracts/addresses.ts` and fill with your contract addresses (update later):

```ts
// src/contracts/addresses.ts
export const PAIR_ADDRESS = "0x0000000000000000000000000000000000000000"; // replace
export const ROUTER_ADDRESS = "0x0000000000000000000000000000000000000000"; // replace
export const TOKENA_ADDRESS = "0x0000000000000000000000000000000000000000"; // replace
export const TOKENB_ADDRESS = "0x0000000000000000000000000000000000000000"; // replace

// BSC testnet WBNB (official)
export const WBNB_ADDRESS = "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd";
```

> **You must replace** the zero addresses above with deployed addresses (Factory/Router/Pair/TokenA/TokenB) later.

---

## Step 6 — Copy ABIs into the frontend

From your Foundry project, copy relevant ABIs into the frontend:

* `out/Pair.sol/Pair.json` → `src/contracts/Pair.json`
* `out/Router.sol/Router.json` → `src/contracts/Router.json`
* OpenZeppelin ERC20 ABI (or Foundry-minted TokenA/TokenB JSON) → `src/contracts/ERC20.json`

If Foundry’s output JSON structure differs, ensure the exported ABI is available. You can also extract ABI array and store it in `src/contracts/*.json`.

---

## Step 7 — Create hooks to interact with contracts

Create `src/hooks/usePair.ts`:

```ts
// src/hooks/usePair.ts
import PairABI from "../contracts/Pair.json";
import ERC20ABI from "../contracts/ERC20.json";
import { useContractRead, useContractWrite, usePrepareContractWrite, useAccount } from "wagmi";
import { PAIR_ADDRESS, TOKENA_ADDRESS, TOKENB_ADDRESS } from "../contracts/addresses";
import { useMemo } from "react";

export function usePair() {
  const { address: user } = useAccount();

  // read reserves
  const { data: reserves } = useContractRead({
    address: PAIR_ADDRESS as `0x${string}`,
    abi: PairABI,
    functionName: "getReserves",
    watch: true,
    enabled: PAIR_ADDRESS !== "0x0000000000000000000000000000000000000000",
  });

  // read LP balance of user
  const { data: lpBalance } = useContractRead({
    address: PAIR_ADDRESS as `0x${string}`,
    abi: PairABI,
    functionName: "balanceOf",
    args: [user || null],
    enabled: !!user && PAIR_ADDRESS !== "0x0000000000000000000000000000000000000000",
    watch: true,
  });

  return {
    reserves,
    lpBalance,
  };
}
```

Create `src/hooks/useERC20.ts`:

```ts
// src/hooks/useERC20.ts
import ERC20ABI from "../contracts/ERC20.json";
import { useContractRead, usePrepareContractWrite, useContractWrite } from "wagmi";

export function useERC20(tokenAddress: string, userAddress?: string | undefined) {
  const balance = useContractRead({
    address: tokenAddress as `0x${string}`,
    abi: ERC20ABI,
    functionName: "balanceOf",
    args: [userAddress ?? null],
    watch: true,
    enabled: tokenAddress !== "0x0000000000000000000000000000000000000000",
  });

  const allowance = useContractRead({
    address: tokenAddress as `0x${string}`,
    abi: ERC20ABI,
    functionName: "allowance",
    args: [userAddress ?? null, "0x0000000000000000000000000000000000000000"], // override spender when calling
    enabled: false,
  });

  const { config } = usePrepareContractWrite({
    address: tokenAddress as `0x${string}`,
    abi: ERC20ABI,
    functionName: "approve",
    args: ["0x0000000000000000000000000000000000000000", "0"], // override on call
    enabled: false,
  });
  const { writeAsync: approve } = useContractWrite(config);

  return { balance, approve };
}
```

> These hooks are minimal helpers to read reserves & LP balance and to approve tokens. We’ll use wagmi hooks directly for write calls in components.

---

## Step 8 — UI components

Create `src/components/WalletConnect.tsx`:

```tsx
// src/components/WalletConnect.tsx
import React from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function WalletConnect() {
  return (
    <div className="p-4">
      <ConnectButton />
    </div>
  );
}
```

Create `src/components/PoolInfo.tsx`:

```tsx
// src/components/PoolInfo.tsx
import React from "react";
import { usePair } from "../hooks/usePair";
import { useAccount } from "wagmi";

export default function PoolInfo() {
  const { reserves, lpBalance } = usePair();
  const { address } = useAccount();

  const r0 = reserves ? Number(BigInt(reserves[0] ?? 0).toString()) : 0;
  const r1 = reserves ? Number(BigInt(reserves[1] ?? 0).toString()) : 0;

  return (
    <div className="p-4 rounded-md shadow bg-white">
      <h2 className="text-lg font-semibold mb-2">Pool Info</h2>
      <div>Reserve0: {r0 ? (r0 / 1e18).toFixed(6) : "—"}</div>
      <div>Reserve1: {r1 ? (r1 / 1e18).toFixed(6) : "—"}</div>
      <div className="mt-2">Your LP balance: {lpBalance ? (Number(BigInt(lpBalance as any).toString()) / 1e18).toFixed(6) : "—"}</div>
      <div className="mt-2 text-sm text-gray-500">Address: {address ?? "not connected"}</div>
    </div>
  );
}
```

> Note: `reserves` values are BigInt-like; we cast for display. For a production UI use `formatUnits` from ethers/viem.

---

## Step 9 — Simple Swap & Liquidity forms (skeletons)

Create `src/components/SwapForm.tsx` (skeleton — includes approve & call router):

```tsx
// src/components/SwapForm.tsx
import React, { useState } from "react";
import RouterABI from "../contracts/Router.json";
import ERC20ABI from "../contracts/ERC20.json";
import { usePrepareContractWrite, useContractWrite, useAccount } from "wagmi";
import { TOKENA_ADDRESS, TOKENB_ADDRESS, ROUTER_ADDRESS } from "../contracts/addresses";
import { parseEther } from "viem";

export default function SwapForm() {
  const { address } = useAccount();
  const [amountIn, setAmountIn] = useState("1");

  // prepare router swap write (swapExactTokensForTokens)
  const { config } = usePrepareContractWrite({
    address: ROUTER_ADDRESS as `0x${string}`,
    abi: RouterABI,
    functionName: "swapExactTokensForTokens",
    args: [parseEther(amountIn), 0, [TOKENA_ADDRESS, TOKENB_ADDRESS], address ?? "0x0"],
    enabled: Boolean(address),
  });

  const { writeAsync } = useContractWrite(config);

  async function onSwap() {
    if (!writeAsync) {
      alert("Connect wallet / check config");
      return;
    }
    await writeAsync();
  }

  return (
    <div className="p-4 rounded-md shadow bg-white mt-4">
      <h3 className="text-lg font-semibold mb-2">Swap</h3>
      <div className="flex gap-2">
        <input value={amountIn} onChange={(e) => setAmountIn(e.target.value)} className="border p-2 rounded w-32" />
        <button onClick={onSwap} className="bg-blue-600 text-white px-4 py-2 rounded">Swap A → B</button>
      </div>
      <p className="text-sm text-gray-500 mt-2">Note: this is a simple demo (no slippage protection)</p>
    </div>
  );
}
```

Create `src/components/LiquidityForm.tsx` (skeleton):

```tsx
// src/components/LiquidityForm.tsx
import React, { useState } from "react";
import RouterABI from "../contracts/Router.json";
import { useAccount, usePrepareContractWrite, useContractWrite } from "wagmi";
import { TOKENA_ADDRESS, TOKENB_ADDRESS, ROUTER_ADDRESS } from "../contracts/addresses";
import { parseEther } from "viem";

export default function LiquidityForm() {
  const { address } = useAccount();
  const [a, setA] = useState("10");
  const [b, setB] = useState("20");

  const { config } = usePrepareContractWrite({
    address: ROUTER_ADDRESS as `0x${string}`,
    abi: RouterABI,
    functionName: "addLiquidity",
    args: [TOKENA_ADDRESS, TOKENB_ADDRESS, parseEther(a), parseEther(b), 0, 0, address ?? "0x0"],
    enabled: Boolean(address),
  });

  const { writeAsync } = useContractWrite(config);

  async function onAdd() {
    if (!writeAsync) {
      alert("Connect wallet");
      return;
    }
    await writeAsync();
  }

  return (
    <div className="p-4 rounded-md shadow bg-white mt-4">
      <h3 className="text-lg font-semibold mb-2">Add Liquidity</h3>
      <div className="flex gap-2">
        <input value={a} onChange={(e) => setA(e.target.value)} className="border p-2 rounded w-24" />
        <input value={b} onChange={(e) => setB(e.target.value)} className="border p-2 rounded w-24" />
        <button onClick={onAdd} className="bg-green-600 text-white px-4 py-2 rounded">Add</button>
      </div>
      <p className="text-sm text-gray-500 mt-2">This demo uses Router.addLiquidity (no approval step shown)</p>
    </div>
  );
}
```

> **Important**: These forms are minimal prototypes. In real usage you must:
>
> * Call `approve` on TokenA/TokenB to let Router spend tokens (use ERC20 `approve` via wagmi).
> * Add `deadline` param to Router calls for safety, and slippage protection (amountOutMin).
> * Handle gas, reverts, transaction receipts, and error handling.

---

## Step 10 — App layout

Create `src/App.tsx`:

```tsx
// src/App.tsx
import React from "react";
import WalletConnect from "./components/WalletConnect";
import PoolInfo from "./components/PoolInfo";
import SwapForm from "./components/SwapForm";
import LiquidityForm from "./components/LiquidityForm";

export default function App() {
  return (
    <div className="min-h-screen p-6">
      <div className="max-w-4xl mx-auto">
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">DosaSwap — Demo UI</h1>
          <WalletConnect />
        </header>

        <main className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <PoolInfo />
            <SwapForm />
          </div>

          <div>
            <LiquidityForm />
          </div>
        </main>
      </div>
    </div>
  );
}
```

---

## Step 11 — Bring in ABIs

Make sure these files exist (copy from Foundry `out/` or create minimal ABIs if needed):

* `src/contracts/Pair.json` — ABI for `getReserves`, `balanceOf`, `mint`, `burn`, `swap`.
* `src/contracts/Router.json` — ABI for `addLiquidity`, `removeLiquidity`, `swapExactTokensForTokens`, etc.
* `src/contracts/ERC20.json` — standard ERC20 ABI (balanceOf, approve, allowance, transferFrom, transfer).

If you don’t have the full JSON artifact, a minimal ABI array will work, e.g.:

```json
[
  { "inputs": [], "name": "getReserves", "outputs": [{ "internalType": "uint112", "name": "", "type": "uint112" }, { "internalType": "uint112", "name": "", "type": "uint112" }], "stateMutability": "view", "type": "function" },
  ...
]
```

---

## Step 12 — Run the app

Install missing dependencies if any and run dev server:

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

---

## What you must do now (manual steps)

1. **Copy ABIs** from your Foundry `out/` to `src/contracts/`.
2. **Update `src/contracts/addresses.ts`** with actual addresses (Pair, Router, TokenA, TokenB).
3. **Approve tokens**: before calling `swap` / `addLiquidity`, approve Router to spend TokenA/TokenB. I provided the skeletons for `approve` in hooks — you’ll wire them in the UI next.
4. **Test flows** on local Anvil fork first, then BSC testnet.

---

## Next steps I can provide immediately (choose one)

* Wire `approve` UI flows (button that calls ERC20.approve, shows allowance).
* Improve `SwapForm` to compute `amountOut` with `getAmountsOut` and add slippage (`amountOutMin`) and deadline.
* Implement `Remove liquidity` flow with proper LP transfer & `removeLiquidity` call.
* Add transaction status UI and toasts (pending / success / fail).
* Scaffold a `./src/utils/format.ts` with helpers to format BigInts using `viem` or `ethers`.

Tell me which of these you want next and I’ll give the exact code to paste (I’ll continue step-by-step).
