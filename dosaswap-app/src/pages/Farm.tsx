import React from "react";
import { useAccount } from "wagmi";
import FarmList from "../components/farm/FarmList";

export default function FarmPage() {
  const { address, isConnected } = useAccount();

  if (!isConnected) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Connect Your Wallet
          </h2>
          <p className="text-gray-600">
            Please connect your wallet to access farming pools.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Farm</h1>
        <p className="text-gray-600">
          Stake LP tokens to earn VADA rewards
        </p>
      </div>
      <FarmList />
    </div>
  );
}
