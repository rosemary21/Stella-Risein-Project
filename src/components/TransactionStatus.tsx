import React from "react";
import type { TxState } from "../types";

interface Props {
  tx: TxState;
  onReset?: () => void;
}

type StatusConfig = {
  border: string;
  icon: React.ReactNode;
  label: string;
  sub?: string;
};

const CONFIG: Record<string, StatusConfig> = {
  simulating: {
    border: "border-blue-500/30 bg-blue-900/20",
    icon: <Spin className="text-blue-400" />,
    label: "Simulating transaction...",
    sub: "Estimating fees and resource usage",
  },
  signing: {
    border: "border-yellow-500/30 bg-yellow-900/20",
    icon: <Spin className="text-yellow-400" />,
    label: "Waiting for signature",
    sub: "Please approve in your wallet",
  },
  pending: {
    border: "border-indigo-500/30 bg-indigo-900/20",
    icon: <Spin className="text-indigo-400" />,
    label: "Transaction pending",
    sub: "Waiting for ledger confirmation...",
  },
  success: {
    border: "border-emerald-500/30 bg-emerald-900/20",
    icon: <CheckIcon />,
    label: "Transaction confirmed",
  },
  failed: {
    border: "border-red-500/30 bg-red-900/20",
    icon: <FailIcon />,
    label: "Transaction failed",
  },
};

export const TransactionStatus: React.FC<Props> = ({ tx, onReset }) => {
  const cfg = CONFIG[tx.status];
  if (!cfg) return null;

  const isDone = tx.status === "success" || tx.status === "failed";

  return (
    <div className={`rounded-xl border p-4 transition-all ${cfg.border}`}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">{cfg.icon}</div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-white">{cfg.label}</p>

          {cfg.sub && (
            <p className="mt-0.5 text-xs text-slate-400">{cfg.sub}</p>
          )}

          {tx.hash && (
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${tx.hash}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block truncate text-xs text-indigo-400 underline
                         hover:text-indigo-300"
            >
              View on Stellar Expert ↗
            </a>
          )}

          {tx.error && (
            <p className="mt-1 break-words text-xs text-red-300">{tx.error}</p>
          )}
        </div>

        {isDone && onReset && (
          <button
            onClick={onReset}
            className="shrink-0 text-lg leading-none text-slate-500 hover:text-slate-300"
            aria-label="Dismiss"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Icons ─────────────────────────────────────────────────────────────────

function Spin({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`h-5 w-5 animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10"
        stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="h-5 w-5 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" clipRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9
           10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
    </svg>
  );
}

function FailIcon() {
  return (
    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" clipRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414
           1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10
           11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1
           1 0 00-1.414-1.414L10 8.586 8.707 7.293z" />
    </svg>
  );
}
