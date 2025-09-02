import { useAccount, useConnect, useDisconnect } from "wagmi";
import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const account = useAccount();
  const { connectors, connect, status, error } = useConnect();
  const { disconnect } = useDisconnect();

  const tabs = [
    { label: "Swap", path: "/" },
    { label: "Liquidity", path: "/liquidity" },
    { label: "Farms", path: "/farms" },
  ];

  return (
    <nav className="w-full bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
        {/* Left Side Navigation */}
        <div className="flex space-x-6">
          {tabs.map((tab) => (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className="text-gray-700 font-medium hover:text-blue-500 transition"
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Right Side Wallet */}
        <div className="relative">
          {account.status === "connected" ? (
            <div className="flex items-center space-x-3">
              <span className="font-mono text-sm bg-gray-100 px-3 py-1 rounded-lg">
                {account.address?.slice(0, 6)}...{account.address?.slice(-4)}
              </span>
              <button
                className="px-3 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                onClick={() => disconnect()}
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div className="dropdown dropdown-end">
              <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition">
                Connect Wallet
              </button>
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border p-2 space-y-2">
                {connectors.map((connector) => (
                  <button
                    key={connector.uid}
                    onClick={() => connect({ connector })}
                    className="w-full text-left px-3 py-2 rounded hover:bg-gray-100 transition"
                  >
                    {connector.name}
                  </button>
                ))}
                {error && (
                  <p className="text-red-500 text-xs px-2">{error.message}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
