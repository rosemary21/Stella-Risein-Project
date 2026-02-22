/**
 * walletKit.ts — StellarWalletsKit singleton + connect/sign helpers.
 */

import {
  StellarWalletsKit,
  WalletNetwork,
  FreighterModule,
  AlbedoModule,
  xBullModule,
  LobstrModule,
  HanaModule,
  type ISupportedWallet,
} from "@creit.tech/stellar-wallets-kit";

export type { ISupportedWallet } from "@creit.tech/stellar-wallets-kit";

// ─── Kit Singleton ─────────────────────────────────────────────────────────
// Constructed once at module level — avoids resetting wallet state on re-render.

export const kit = new StellarWalletsKit({
  network: WalletNetwork.TESTNET,
  selectedWalletId: "freighter",
  modules: [
    new FreighterModule(),
    new AlbedoModule(),
    new xBullModule(),
    new LobstrModule(),
    new HanaModule(),
  ],
});

// ─── Connect ───────────────────────────────────────────────────────────────

/**
 * Open the kit's wallet-selection modal.
 * Resolves with the connected public key and wallet ID.
 * Rejects if the user closes the modal or the wallet throws.
 */
export async function connectWallet(): Promise<{
  publicKey: string;
  walletId: string;
}> {
  return new Promise((resolve, reject) => {
    kit.openModal({
      onWalletSelected: async (option: ISupportedWallet) => {
        try {
          kit.setWallet(option.id);
          const { address } = await kit.getAddress();
          resolve({ publicKey: address, walletId: option.id });
        } catch (err) {
          reject(err);
        }
      },
    });
  });
}

// ─── Sign ──────────────────────────────────────────────────────────────────

/**
 * Sign a transaction XDR with the active wallet.
 * Returns the signed XDR string.
 */
export async function signTx(
  txXdr: string,
  publicKey: string
): Promise<string> {
  const { signedTxXdr } = await kit.signTransaction(txXdr, {
    networkPassphrase: WalletNetwork.TESTNET,
    address: publicKey,
  });
  return signedTxXdr;
}
