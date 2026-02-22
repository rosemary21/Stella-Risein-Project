import React from "react";
import type { WalletState } from "../types";

interface Props {
  wallet: WalletState;
  onConnect: () => void;
  onDisconnect: () => void;
  onClearError: () => void;
}

const ERROR_LABELS: Record<string, string> = {
  WALLET_NOT_FOUND:
    "Wallet extension not found. Install Freighter, Albedo, or xBull and try again.",
  USER_REJECTED:
    "Connection cancelled. Please approve the request in your wallet.",
  INSUFFICIENT_BALANCE: "Insufficient XLM balance to pay transaction fees.",
  NETWORK_MISMATCH:
    "Network mismatch. Switch your wallet to Stellar Testnet.",
  UNKNOWN: "An unexpected error occurred. Please try again.",
};

export const WalletPanel: React.FC<Props> = ({
  wallet,
  onConnect,
  onDisconnect,
  onClearError,
}) => {
  const truncate = (addr: string) =>
    `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
      <h2 className="mb-4 text-lg font-semibold text-white">Wallet</h2>

      {wallet.isConnected && wallet.publicKey ? (
        <div className="space-y-3">
          {/* Status indicator */}
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            <span className="text-sm text-slate-300">Connected</span>
          </div>

          {/* Public key */}
          <div className="rounded-lg bg-slate-800/60 px-3 py-2 font-mono text-sm text-slate-200 break-all">
            {truncate(wallet.publicKey)}
          </div>

          {/* Wallet name */}
          {wallet.walletId && (
            <p className="text-xs capitalize text-slate-500">
              via {wallet.walletId}
            </p>
          )}

          <button
            onClick={onDisconnect}
            className="w-full rounded-lg border border-red-500/40 px-4 py-2 text-sm
                       text-red-400 transition hover:bg-red-500/10 active:scale-95"
          >
            Disconnect
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-400">
            Connect your Stellar wallet to post messages and interact with the
            contract.
          </p>
          <button
            onClick={onConnect}
            disabled={wallet.isConnecting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium
                       text-white transition hover:bg-indigo-500 active:scale-95
                       disabled:cursor-not-allowed disabled:opacity-60"
          >
            {wallet.isConnecting ? (
              <span className="flex items-center justify-center gap-2">
                <Spinner size={14} />
                Connecting...
              </span>
            ) : (
              "Connect Wallet"
            )}
          </button>

          {/* Supported wallets hint */}
          <p className="text-center text-xs text-slate-600">
            Freighter · Albedo · xBull · LOBSTR · Hana
          </p>
        </div>
      )}

      {/* Error banner */}
      {wallet.error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-900/20 p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs text-red-300">
              {ERROR_LABELS[wallet.error.code] ?? wallet.error.message}
            </p>
            <button
              onClick={onClearError}
              className="shrink-0 text-red-400 hover:text-red-200 text-base leading-none"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Inline Spinner ────────────────────────────────────────────────────────

const Spinner: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg
    className="animate-spin"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
  >
    <circle
      className="opacity-25"
      cx="12" cy="12" r="10"
      stroke="currentColor" strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
    />
  </svg>
);
