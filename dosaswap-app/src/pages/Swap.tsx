// src/pages/Swap.tsx
import SwapBox from "../components/swap/SwapBox";

export default function SwapPage() {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SwapBox />
        <div className="bg-white rounded-xl shadow p-6">
          <h4 className="font-semibold">Swap Details</h4>
          <p className="text-sm text-slate-600 mt-2">Route preview, price chart, and other analytics will appear here.</p>
        </div>
      </div>
    </div>
  );
}
