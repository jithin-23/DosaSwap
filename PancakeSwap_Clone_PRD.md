# PancakeSwap-Style DEX (AMM) – Product & Technical Requirements

## 1. Executive Summary
Build a production-grade, PancakeSwap-style decentralized exchange (DEX) on BNB Smart Chain (BSC) with:
- Swap (AMM) for BEP-20 tokens
- Liquidity pools with LP tokens
- Farms (yield farming using a MasterChef-like contract)
- Staking pools (single-asset staking)
- A web app (swap/liquidity/farms/pools/portfolio/analytics)

Scope targets Uniswap v2/PancakeSwap v2 feature parity first. Optional v3-style concentrated liquidity can follow as a phase-two.

Outcomes:
- Deploy core smart contracts on BSC testnet, then mainnet
- Launch a usable UI with wallet connectivity and analytics
- Provide subgraph/indexing for charts and historical data

Non-goals (initial): limit orders, leverage/derivatives, cross-chain swaps.

---

## 2. Objectives & Success Metrics
- Objective: Ship a reliable AMM DEX on BSC with farms and pools.
- KPIs:
  - TVL: ≥ $X in 60 days post-launch
  - Daily Active Users: ≥ N
  - Swap Volume: ≥ $V/day average
  - Failed tx rate < 2%, frontend error rate < 1%
  - Time-to-finality UX < 10s perceived (pending + confirmation messaging)

---

## 3. Glossary
- BEP-20: ERC-20-equivalent token standard on BSC
- AMM: Automated Market Maker using constant product formula x·y=k (v2)
- Factory: Contract that creates Pair (pool) contracts
- Router: User-facing contract that routes add/remove liquidity and swaps
- Pair: Liquidity pool contract holding two tokens and minting LP tokens
- LP token: Receipt token representing share of a pool
- MasterChef: Farming contract distributing rewards to LP stakers
- WBNB: Wrapped BNB used as ERC-20/BEP-20-compatible base asset

---

## 4. System Architecture

```
 +--------------------+        +---------------------------+
 |  Users & Wallets   |<-----> |  Web App (Next/React)     |
 +--------------------+        |  Ethers.js/viem + Wagmi   |
           |                   +---------------------------+
           |                             |
           v                             v
 +--------------------+        +---------------------------+
 |  Router (v2)       |<-----> |  Factory (v2)             |
 |  add/remove/swap   |        |  creates Pair pools       |
 +--------------------+        +---------------------------+
           |                             |
           v                             v
 +--------------------+        +---------------------------+
 |  Pair (Pool, v2)   |<------>|  LP Token (ERC20)         |
 |  x*y=k, fees       |        |  minted/burned by Pair    |
 +--------------------+        +---------------------------+
           |
           v
 +--------------------+        +---------------------------+
 |  MasterChef (Farms)|<------>|  Reward Token (CAKEx)     |
 |  stake LP, earn    |        |  BEP-20 with mint/burn    |
 +--------------------+        +---------------------------+
           |
           v
 +--------------------+        +---------------------------+
 |  Subgraph/Indexer  |<------>|  Analytics/Charts         |
 +--------------------+        +---------------------------+
```

---

## 5. Smart Contracts

### 5.1 Core AMM (v2-equivalent)
- Factory
  - createPair(tokenA, tokenB) → Pair
  - feeTo, feeToSetter (protocol fee recipient)
  - Emits PairCreated events

- Pair (per pool)
  - Constant product x·y = k, 0.25% fee default (configurable)
  - Reserves tracking, price cumulative for TWAP
  - mint/burn (LP tokens), swap, sync, skim
  - Events: Mint, Burn, Swap, Sync

- Router
  - addLiquidity/removeLiquidity for token-token and token-WBNB
  - swapExactTokensForTokens / swapTokensForExactTokens
  - paths (multi-hop), amountOutMin/amountInMax for slippage
  - supports permit (EIP-2612) when available

- LP Token
  - Standard ERC-20 minted/burned by Pair only
  - Name/Symbol: e.g., "CAKEx-LP", per-pair symbol meta on frontend

- WBNB
  - Use canonical WBNB on BSC

Fee model (default): 0.25% per swap
- 0.17% to LP providers
- 0.03% to protocol treasury
- 0.05% to buyback/rewards (configurable switch)

Admin & Safety
- Ownable/AccessControl on Factory feeToSetter
- Timelock for sensitive changes (feeTo, emissions)
- Pausable on Router critical paths (optional)

### 5.2 Farming (MasterChef-like)
- Reward token (CAKEx)
  - BEP-20, mint controlled by MasterChef
  - Emissions schedule configurable per block or per second

- MasterChef
  - Pools: stake LP tokens to earn CAKEx
  - Allocation points per pool, update rewards, deposit/withdraw
  - Emergency withdraw, dev address/treasury configuration
  - Events: Deposit, Withdraw, EmergencyWithdraw, Set, UpdateEmission

### 5.3 Staking Pools (Syrup-like)
- Single-asset staking of CAKEx or partner tokens
- Fixed APR or rewards bucket model
- Optional lockups and early withdrawal fee

### 5.4 Oracles and TWAP
- Maintain cumulative prices in Pair for TWAP
- Expose getAmountOut, getAmountIn utility on Router
- Optional Chainlink price feeds for UI reference prices

### 5.5 Upgradability Strategy
- Immutable AMM core (Factory/Pair) for safety
- Upgradeable ancillary contracts (MasterChef v2, Staking) via proxies if needed
- Governance-controlled deployment and migration scripts

### 5.6 Security Requirements
- Reentrancy guards on state-changing functions
- Checks-Effects-Interactions, safe transfers
- Slippage protections, deadlines on swaps & liquidity ops
- Access control reviewed; timelock enforced
- Auditable: static analysis (Slither), fuzz (Foundry), property tests

---

## 6. Frontend Web Application

### 6.1 Tech Stack
- Next.js/React, TypeScript
- Wagmi + viem (or ethers v6)
- State: Zustand/Redux (lightweight)
- UI: Tailwind/Chakra/Ant (choose one)

### 6.2 Pages & Features
- Swap
  - Token selector, amount in/out, route preview, price impact, min received
  - Slippage settings (0.1/0.5/1% + custom), tx deadline, expert mode
  - Approvals (ERC-20), permit when supported

- Liquidity
  - Add/Remove for token-token and token-WBNB
  - Show position value, share of pool, pooled tokens, APY indication

- Farms
  - List pools with APR/APY, TVL, multiplier, rewards/day
  - Stake/unstake LP, harvest rewards, claim-all

- Pools (Staking)
  - Stake CAKEx or partner tokens, show APR, lockups, rewards, claim

- Portfolio
  - User’s balances, LP positions, farmed rewards

- Analytics
  - Token/pair pages: volume, liquidity, price charts (1D/1W/1M)
  - Top pairs, top tokens, fee earnings

- Settings
  - Slippage, deadline, expert mode toggle, language, theme

### 6.3 Wallets
- MetaMask, WalletConnect v2, Coinbase Wallet
- Network prompts for BSC mainnet/testnet

### 6.4 i18n & Accessibility
- English initially, add locales via i18next
- Keyboard navigation, color contrast, semantic HTML

---

## 7. Indexing, Data & Analytics
- Subgraph (The Graph hosted service) for BSC if available; else custom indexer
- Entities: Token, Pair, Bundle (BNB price), Transaction, Swap, Mint, Burn, HourData, DayData
- Derived fields: volumeUSD, liquidityUSD using reference BUSD/USDT pairs
- Backfill on reorgs; handle block-by-block updates
- Expose REST/GraphQL endpoints used by frontend analytics

---

## 8. Non-Functional Requirements
- Security: no critical vulnerabilities; audits before mainnet
- Performance: UI < 150ms interactions; charts cached; RPC load balanced
- Scalability: pools up to thousands; volume up to 1k tx/min peak
- Reliability: 99.9% UI uptime; monitoring & alerts in place
- Compliance: OSS licenses respected (Uniswap v2 GPL, Uni v3 BSL restrictions)

---

## 9. Networks, Deployment & Ops
- Networks
  - BSC Testnet (Chapel): initial deployments
  - BSC Mainnet: post-test, post-audit

- Addresses (to fill post-deploy)
  - Factory: 0x...
  - Router: 0x...
  - MasterChef: 0x...
  - Reward Token (CAKEx): 0x...
  - WBNB (canonical): 0x...

- Environment
  - RPC endpoints (public and private)
  - Alchemy/QuickNode or similar; fallbacks
  - Subgraph URL / Indexer service URL

- Monitoring & Ops
  - Sentry/Datadog for UI, OpenTelemetry if applicable
  - Prometheus/Grafana for indexer and any backend
  - On-call runbook for incidents; timelock ops procedure

---

## 10. Security, Testing & Audit Plan
- Development testing
  - Unit tests: core math (getAmountOut/In), pair invariants, fee distribution
  - Fuzz tests: swap sequences, add/remove liquidity under random flows
  - Differential tests against reference Uniswap v2/Pancake v2

- Pre-deploy checks
  - Slither, Echidna/Foundry fuzzing, Mythril optional
  - Third-party audit (scope: Factory/Pair/Router/MasterChef/Token)

- Bug bounty
  - Public program after mainnet launch

---

## 11. Milestones & Deliverables
- M1: Architecture & Spec sign-off (this document), repositories initialized
- M2: AMM core contracts adapted for BSC, unit tests green
- M3: Router integration + basic swap/liquidity UI
- M4: MasterChef + Farms UI, reward token
- M5: Staking pools, portfolio page, analytics MVP (subgraph)
- M6: Security hardening, audits, testnet beta
- M7: Mainnet launch, monitoring, docs & runbooks

Deliverables
- Smart contracts (core + farms + staking) with tests and deployment scripts
- Web app (swap, liquidity, farms, pools, portfolio, analytics)
- Subgraph/indexer and hosted endpoints
- Documentation: runbooks, admin guide, user guide

---

## 12. Acceptance Criteria
- Users can swap tokens with slippage protection and view price impact
- Users can add/remove liquidity and receive LP tokens
- Users can stake LP tokens in farms and harvest rewards
- Users can stake CAKEx (or partner tokens) in pools
- Analytics show volume/liquidity/price charts for pairs and tokens
- All contracts verified on BscScan; addresses documented
- Security review completed; no critical/high findings outstanding

---

## 13. Appendix

### 13.1 Initial Token & Pool List (Testnet)
- Tokens: WBNB (canonical), BUSD, USDT, USDC (testnet mocks if needed)
- Seed pools: WBNB/BUSD, WBNB/USDT, BUSD/USDT

### 13.2 Default UX Settings
- Slippage: 0.5% default; 0.1/0.5/1% presets; custom allowed
- Tx deadline: 20 minutes default
- Price impact warnings: >3% warn, >10% block unless expert mode

### 13.3 References
- PancakeSwap v2 contracts (GPL): `https://github.com/pancakeswap/pancake-swap-core`
- PancakeSwap v2 periphery: `https://github.com/pancakeswap/pancake-swap-periphery`
- Uniswap v2 docs: `https://docs.uniswap.org/`
- The Graph: `https://thegraph.com/`

