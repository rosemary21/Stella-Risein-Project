
export type WalletId =
  | "freighter"
  | "albedo"
  | "xbull"
  | "lobstr"
  | "hana";

export interface WalletState {
  isConnected: boolean;
  publicKey: string | null;
  walletId: WalletId | null;
  isConnecting: boolean;
  error: WalletError | null;
}

export type WalletErrorCode =
  | "WALLET_NOT_FOUND"
  | "USER_REJECTED"
  | "INSUFFICIENT_BALANCE"
  | "NETWORK_MISMATCH"
  | "UNKNOWN";

export interface WalletError {
  code: WalletErrorCode;
  message: string;
  raw?: unknown;
}


export interface ContractState {
  count: number;
  userMessage: string | null;
  isLoadingCount: boolean;
  isLoadingMessage: boolean;
}


export type TxStatus =
  | "idle"
  | "simulating"
  | "signing"
  | "pending"
  | "success"
  | "failed";

export interface TxState {
  status: TxStatus;
  hash: string | null;
  error: string | null;
}


export interface ContractEvent {
  id: string;
  ledger: number;
  ledgerClosedAt: string;
  pagingToken: string;
  topic: string[];
  author: string;
  text: string;
}

export interface EventFeedState {
  events: ContractEvent[];
  isPolling: boolean;
  lastError: string | null;
}
