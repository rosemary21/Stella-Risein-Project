import { useState, useCallback } from "react";
import { connectWallet, signTx } from "../lib/walletKit";
import type { WalletState, WalletError, WalletErrorCode } from "../types";

// ─── Error Classification ──────────────────────────────────────────────────

function classifyError(err: unknown): WalletError {
  const raw = err as Record<string, unknown>;
  const message =
    typeof raw?.message === "string" ? raw.message : String(err);
  const lower = message.toLowerCase();

  let code: WalletErrorCode = "UNKNOWN";

  if (
    lower.includes("not found") ||
    lower.includes("not installed") ||
    lower.includes("extension") ||
    lower.includes("unavailable")
  ) {
    code = "WALLET_NOT_FOUND";
  } else if (
    lower.includes("rejected") ||
    lower.includes("declined") ||
    lower.includes("cancelled") ||
    lower.includes("user denied")
  ) {
    code = "USER_REJECTED";
  } else if (lower.includes("insufficient") || lower.includes("balance")) {
    code = "INSUFFICIENT_BALANCE";
  } else if (lower.includes("network") || lower.includes("passphrase")) {
    code = "NETWORK_MISMATCH";
  }

  return { code, message, raw: err };
}

// ─── Hook ──────────────────────────────────────────────────────────────────

const INITIAL_STATE: WalletState = {
  isConnected: false,
  publicKey: null,
  walletId: null,
  isConnecting: false,
  error: null,
};

export function useWallet() {
  const [state, setState] = useState<WalletState>(INITIAL_STATE);

  const connect = useCallback(async () => {
    setState((s) => ({ ...s, isConnecting: true, error: null }));
    try {
      const { publicKey, walletId } = await connectWallet();
      setState({
        isConnected: true,
        publicKey,
        walletId: walletId as WalletState["walletId"],
        isConnecting: false,
        error: null,
      });
    } catch (err) {
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: classifyError(err),
      }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  const signTransaction = useCallback(
    async (txXdr: string): Promise<string> => {
      if (!state.publicKey) throw new Error("No wallet connected");
      try {
        return await signTx(txXdr, state.publicKey);
      } catch (err) {
        const walletError = classifyError(err);
        setState((s) => ({ ...s, error: walletError }));
        throw walletError;
      }
    },
    [state.publicKey]
  );

  const clearError = useCallback(() => {
    setState((s) => ({ ...s, error: null }));
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    signTransaction,
    clearError,
  };
}
