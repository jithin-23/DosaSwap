import { useAccount, useConnect, useDisconnect } from 'wagmi'

function App() {
  const account = useAccount()
  const { connectors, connect, status, error } = useConnect()
  const { disconnect } = useDisconnect()

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">

        {/* Account Section */}
        <div className="bg-white rounded-2xl shadow p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Account</h2>

          <div className="space-y-2 text-gray-600">
            <p>
              <span className="font-medium">Status:</span> {account.status}
            </p>
            <p>
              <span className="font-medium">Address:</span>{" "}
              {account.address ? (
                <span className="font-mono">{account.address}</span>
              ) : (
                "Not connected"
              )}
            </p>
            <p>
              <span className="font-medium">Chain ID:</span>{" "}
              {account.chainId ?? "—"}
            </p>
          </div>

          {account.status === "connected" && (
            <button
              className="mt-4 px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition"
              type="button"
              onClick={() => disconnect()}
            >
              Disconnect
            </button>
          )}
        </div>

        {/* Connect Section */}
        <div className="bg-white rounded-2xl shadow p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Connect Wallet</h2>

          <div className="flex flex-wrap gap-3">
            {connectors.map((connector) => (
              <button
                key={connector.uid}
                onClick={() => connect({ connector })}
                className="px-4 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition"
                type="button"
              >
                {connector.name}
              </button>
            ))}
          </div>

          <div className="mt-4 text-sm text-gray-500">
            <p>Status: {status}</p>
            {error && <p className="text-red-500">{error.message}</p>}
          </div>
        </div>

      </div>
    </div>
  )
}

export default App
