/**
 * stellar.ts — Singleton RPC server + network constants + utilities.
 */

import {
  Networks,
  nativeToScVal,
  xdr,
  Contract,
  Address,
} from "@stellar/stellar-sdk";
import { rpc as SorobanRpc, scValToNative } from "@stellar/stellar-sdk";


export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";


export const server = new SorobanRpc.Server(RPC_URL, { allowHttp: false });


export function getContractId(): string {
  const id = import.meta.env.VITE_CONTRACT_ID as string | undefined;
  if (!id) {
    throw new Error(
      "VITE_CONTRACT_ID is not set. Run npm run deploy and add the contract ID to your .env file."
    );
  }
  return id;
}

export function getContract(): Contract {
  return new Contract(getContractId());
}


export function addressToScVal(publicKey: string): xdr.ScVal {
  return new Address(publicKey).toScVal();
}

export function stringToScVal(text: string): xdr.ScVal {
  return nativeToScVal(text, { type: "string" });
}

export function decodeScVal(val: xdr.ScVal): unknown {
  return scValToNative(val);
}


export async function pollTransaction(
  hash: string,
  maxAttempts = 30
): Promise<SorobanRpc.Api.GetSuccessfulTransactionResponse> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const result = await server.getTransaction(hash);

    if (result.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
      return result as SorobanRpc.Api.GetSuccessfulTransactionResponse;
    }
    if (result.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`Transaction failed on-chain. Hash: ${hash}`);
    }
  }
  throw new Error(
    `Transaction not confirmed after ${maxAttempts * 2}s. Hash: ${hash}`
  );
}
