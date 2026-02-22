import React from "react";
import { useWallet } from "./hooks/useWallet";
import { useContract } from "./hooks/useContract";
import { useEvents } from "./hooks/useEvents";
import { WalletPanel } from "./components/WalletPanel";
import { MessageBoard } from "./components/MessageBoard";
import { EventFeed } from "./components/EventFeed";

export default function App() {
  const wallet = useWallet();

  const { txState, contractState, setMessage, getMessage, getCount, resetTx } =
    useContract(wallet.publicKey, wallet.signTransaction);

  const eventFeed = useEvents(true);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Background glow orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2
                        rounded-full bg-indigo-900/25 blur-3xl" />
        <div className="absolute bottom-0 right-10 h-72 w-72
                        rounded-full bg-violet-900/20 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-10">
        {/* Header */}
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400
                             bg-clip-text text-transparent">
              StellarNexus
            </span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Soroban message board · Stellar Testnet
          </p>
        </header>

        {/* 3-column grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left: Wallet */}
          <div>
            <WalletPanel
              wallet={wallet}
              onConnect={wallet.connect}
              onDisconnect={wallet.disconnect}
              onClearError={wallet.clearError}
            />
          </div>

          {/* Center: Message Board */}
          <div>
            <MessageBoard
              publicKey={wallet.publicKey}
              contractState={contractState}
              txState={txState}
              onSetMessage={setMessage}
              onGetMessage={getMessage}
              onGetCount={getCount}
              onResetTx={resetTx}
            />
          </div>

          {/* Right: Event Feed */}
          <div>
            <EventFeed
              feed={eventFeed}
              onClear={eventFeed.clearEvents}
            />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-xs text-slate-700">
          Network: Stellar Testnet &nbsp;·&nbsp; Contract:{" "}
          <code className="font-mono">
            {(import.meta.env.VITE_CONTRACT_ID as string | undefined)
              ? (import.meta.env.VITE_CONTRACT_ID as string).slice(0, 10) + "..."
              : "not configured"}
          </code>
        </footer>
      </div>
    </div>
  );
}
