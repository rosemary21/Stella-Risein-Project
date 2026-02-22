import { useState, useCallback } from "react";
import {
  TransactionBuilder,
  BASE_FEE,
  Transaction,
} from "@stellar/stellar-sdk";
import { rpc as SorobanRpc } from "@stellar/stellar-sdk";
import {
  server,
  getContract,
  addressToScVal,
  stringToScVal,
  decodeScVal,
  pollTransaction,
  NETWORK_PASSPHRASE,
} from "../lib/stellar";
import type { TxState, ContractState } from "../types";

// ─── Initial State ─────────────────────────────────────────────────────────

const IDLE_TX: TxState = { status: "idle", hash: null, error: null };
const IDLE_CONTRACT: ContractState = {
  count: 0,
  userMessage: null,
  isLoadingCount: false,
  isLoadingMessage: false,
};

// ─── Hook ──────────────────────────────────────────────────────────────────

export function useContract(
  publicKey: string | null,
  signTransaction: (xdr: string) => Promise<string>
) {
  const [txState, setTxState] = useState<TxState>(IDLE_TX);
  const [contractState, setContractState] =
    useState<ContractState>(IDLE_CONTRACT);

  // ── Internal write flow ────────────────────────────────────────────────

  const invokeWrite = useCallback(
    async (
      functionName: string,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      args: any[]
    ): Promise<string> => {
      if (!publicKey) throw new Error("Wallet not connected");

      setTxState({ status: "simulating", hash: null, error: null });

      try {
        // 1. Load source account
        const account = await server.getAccount(publicKey);

        // 2. Build transaction
        const contract = getContract();
        const rawTx = new TransactionBuilder(account, {
          fee: BASE_FEE,
          networkPassphrase: NETWORK_PASSPHRASE,
        })
          .addOperation(contract.call(functionName, ...args))
          .setTimeout(30)
          .build();

        // 3. Simulate + assemble resource data
        const preparedTx = await server.prepareTransaction(rawTx);

        setTxState((s) => ({ ...s, status: "signing" }));

        // 4. Sign via wallet
        const signedXdr = await signTransaction(preparedTx.toXDR());

        setTxState((s) => ({ ...s, status: "pending" }));

        // 5. Submit
        const signedTx = TransactionBuilder.fromXDR(
          signedXdr,
          NETWORK_PASSPHRASE
        ) as Transaction;

        const sendResult = await server.sendTransaction(signedTx);

        if (sendResult.status === "ERROR") {
          throw new Error(
            `Send error: ${JSON.stringify(sendResult.errorResult)}`
          );
        }

        // 6. Poll until confirmed
        await pollTransaction(sendResult.hash);

        setTxState({ status: "success", hash: sendResult.hash, error: null });
        return sendResult.hash;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setTxState({ status: "failed", hash: null, error: msg });
        throw err;
      }
    },
    [publicKey, signTransaction]
  );

  // ── set_message ────────────────────────────────────────────────────────

  const setMessage = useCallback(
    async (text: string) => {
      if (!publicKey) throw new Error("Wallet not connected");
      await invokeWrite("set_message", [
        addressToScVal(publicKey),
        stringToScVal(text),
      ]);
    },
    [publicKey, invokeWrite]
  );

  // ── get_message (read-only simulation) ────────────────────────────────

  const getMessage = useCallback(
    async (author: string) => {
      setContractState((s) => ({ ...s, isLoadingMessage: true }));
      try {
        const account = await server.getAccount(author);
        const contract = getContract();

        const tx = new TransactionBuilder(account, {
          fee: BASE_FEE,
          networkPassphrase: NETWORK_PASSPHRASE,
        })
          .addOperation(contract.call("get_message", addressToScVal(author)))
          .setTimeout(30)
          .build();

        const sim = await server.simulateTransaction(tx);

        if (SorobanRpc.Api.isSimulationError(sim)) {
          throw new Error(`Simulation error: ${sim.error}`);
        }

        const retval = (
          sim as SorobanRpc.Api.SimulateTransactionSuccessResponse
        ).result?.retval;

        const message = retval ? (decodeScVal(retval) as string) : "";
        setContractState((s) => ({
          ...s,
          userMessage: message,
          isLoadingMessage: false,
        }));
        return message;
      } catch (err) {
        setContractState((s) => ({ ...s, isLoadingMessage: false }));
        throw err;
      }
    },
    []
  );

  // ── get_count (read-only simulation) ──────────────────────────────────

  const getCount = useCallback(
    async (sourcePublicKey: string) => {
      setContractState((s) => ({ ...s, isLoadingCount: true }));
      try {
        const account = await server.getAccount(sourcePublicKey);
        const contract = getContract();

        const tx = new TransactionBuilder(account, {
          fee: BASE_FEE,
          networkPassphrase: NETWORK_PASSPHRASE,
        })
          .addOperation(contract.call("get_count"))
          .setTimeout(30)
          .build();

        const sim = await server.simulateTransaction(tx);

        if (SorobanRpc.Api.isSimulationError(sim)) {
          throw new Error(`Simulation error: ${sim.error}`);
        }

        const retval = (
          sim as SorobanRpc.Api.SimulateTransactionSuccessResponse
        ).result?.retval;

        const count = retval ? (decodeScVal(retval) as number) : 0;
        setContractState((s) => ({ ...s, count, isLoadingCount: false }));
        return count;
      } catch (err) {
        setContractState((s) => ({ ...s, isLoadingCount: false }));
        throw err;
      }
    },
    []
  );

  const resetTx = useCallback(() => {
    setTxState(IDLE_TX);
  }, []);

  return {
    txState,
    contractState,
    setMessage,
    getMessage,
    getCount,
    resetTx,
  };
}
