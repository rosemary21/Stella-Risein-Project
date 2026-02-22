import React, { useState, useEffect } from "react";
import { TransactionStatus } from "./TransactionStatus";
import type { ContractState, TxState } from "../types";

interface Props {
  publicKey: string | null;
  contractState: ContractState;
  txState: TxState;
  onSetMessage: (text: string) => Promise<void>;
  onGetMessage: (author: string) => Promise<void>;
  onGetCount: (author: string) => Promise<void>;
  onResetTx: () => void;
}

export const MessageBoard: React.FC<Props> = ({
  publicKey,
  contractState,
  txState,
  onSetMessage,
  onGetMessage,
  onGetCount,
  onResetTx,
}) => {
  const [draft, setDraft] = useState("");
  const [queryAddr, setQueryAddr] = useState("");
  const [queryResult, setQueryResult] = useState<string | null>(null);

  // Auto-load user's data on connect
  useEffect(() => {
    if (publicKey) {
      onGetMessage(publicKey).catch(() => {});
      onGetCount(publicKey).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicKey]);

  const isBusy =
    txState.status !== "idle" &&
    txState.status !== "success" &&
    txState.status !== "failed";

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !publicKey || isBusy) return;
    try {
      await onSetMessage(draft.trim());
      setDraft("");
      // Refresh after write
      if (publicKey) {
        onGetCount(publicKey).catch(() => {});
        onGetMessage(publicKey).catch(() => {});
      }
    } catch {
      // error already in txState
    }
  };

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const addr = queryAddr.trim() || publicKey;
    if (!addr) return;
    try {
      await onGetMessage(addr);
      setQueryResult(contractState.userMessage);
    } catch (err) {
      setQueryResult(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Message Board</h2>
        <div className="rounded-full bg-indigo-900/50 px-3 py-1 text-xs text-indigo-300">
          {contractState.isLoadingCount ? (
            <span className="animate-pulse">...</span>
          ) : (
            `${contractState.count} messages`
          )}
        </div>
      </div>

      {/* Post message */}
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Post a Message
        </h3>
        <form onSubmit={handlePost} className="space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              publicKey ? "Write your message..." : "Connect a wallet to post"
            }
            disabled={!publicKey || isBusy}
            rows={3}
            maxLength={256}
            className="w-full resize-none rounded-lg border border-white/10
                       bg-slate-800/60 px-3 py-2 text-sm text-slate-100
                       placeholder-slate-500 focus:border-indigo-500
                       focus:outline-none focus:ring-1 focus:ring-indigo-500
                       disabled:cursor-not-allowed disabled:opacity-50"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600">{draft.length}/256</span>
            <button
              type="submit"
              disabled={!publicKey || !draft.trim() || isBusy}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium
                         text-white transition hover:bg-indigo-500 active:scale-95
                         disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? "Processing..." : "Post Message"}
            </button>
          </div>
        </form>
      </section>

      {/* Transaction status */}
      <TransactionStatus tx={txState} onReset={onResetTx} />

      {/* Your current message */}
      {publicKey && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Your Current Message
          </h3>
          <div className="rounded-lg border border-white/10 bg-slate-800/40 px-3 py-2 min-h-[2.5rem]">
            {contractState.isLoadingMessage ? (
              <p className="text-sm italic text-slate-500 animate-pulse">
                Loading...
              </p>
            ) : contractState.userMessage ? (
              <p className="text-sm text-slate-200">{contractState.userMessage}</p>
            ) : (
              <p className="text-sm italic text-slate-500">
                No message stored yet
              </p>
            )}
          </div>
        </section>
      )}

      {/* Query any address */}
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Query Any Address
        </h3>
        <form onSubmit={handleQuery} className="space-y-2">
          <div className="flex gap-2">
            <input
              value={queryAddr}
              onChange={(e) => setQueryAddr(e.target.value)}
              placeholder={publicKey ?? "G... Stellar address"}
              className="flex-1 rounded-lg border border-white/10 bg-slate-800/60
                         px-3 py-2 text-sm text-slate-100 placeholder-slate-500
                         focus:border-indigo-500 focus:outline-none focus:ring-1
                         focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!publicKey}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium
                         text-white transition hover:bg-slate-600 active:scale-95
                         disabled:opacity-50"
            >
              Fetch
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
