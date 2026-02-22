/**
 * deploy.ts — Deploy the NexusStore Soroban contract to Stellar Testnet.
 *
 * Usage:
 *   npm run deploy
 *   # or with an existing key:
 *   DEPLOY_SECRET_KEY=S... npm run deploy
 *   # to also write to .env:
 *   WRITE_ENV=true npm run deploy
 *
 * Prerequisites:
 *   Build the contract first:
 *     npm run contract:build
 */

import * as StellarSDK from "@stellar/stellar-sdk";
import { rpc as SorobanRpc } from "@stellar/stellar-sdk";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Configuration ─────────────────────────────────────────────────────────

const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = StellarSDK.Networks.TESTNET;
const FRIENDBOT_URL = "https://friendbot.stellar.org";

const WASM_PATH = path.resolve(
  __dirname,
  "../contracts/nexus_store/target/wasm32-unknown-unknown/release/nexus_store.wasm"
);

// ─── Server ────────────────────────────────────────────────────────────────

const server = new SorobanRpc.Server(RPC_URL, { allowHttp: false });

// ─── Helpers ───────────────────────────────────────────────────────────────

async function fundViaFriendbot(publicKey: string): Promise<void> {
  console.log(`  Funding ${publicKey.slice(0, 8)}... via Friendbot`);
  const resp = await fetch(`${FRIENDBOT_URL}?addr=${publicKey}`);
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Friendbot failed: ${resp.status} — ${text}`);
  }
  console.log("  Friendbot request accepted. Waiting for account to appear on ledger...");

  // Poll until the account is visible on the RPC (up to ~30s)
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    try {
      await server.getAccount(publicKey);
      console.log("  Account confirmed on ledger.");
      return;
    } catch {
      process.stdout.write(`  Polling account... (${i + 1}/15)\r`);
    }
  }
  throw new Error("Account did not appear on ledger within 30 seconds after Friendbot.");
}

async function buildAndSend(
  keypair: StellarSDK.Keypair,
  operation: StellarSDK.xdr.Operation
): Promise<SorobanRpc.Api.GetSuccessfulTransactionResponse> {
  const account = await server.getAccount(keypair.publicKey());

  const tx = new StellarSDK.TransactionBuilder(account, {
    fee: StellarSDK.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(30)
    .build();

  // simulate + assemble resource data in one call
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(keypair);

  console.log(`  Submitting tx ${prepared.hash().toString("hex").slice(0, 12)}...`);
  const response = await server.sendTransaction(prepared);

  if (response.status === "ERROR") {
    throw new Error(
      `Submission error: ${JSON.stringify(response.errorResult)}`
    );
  }

  // Poll until ledger confirms
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const result = await server.getTransaction(response.hash);

    if (result.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
      console.log("  Confirmed.");
      return result as SorobanRpc.Api.GetSuccessfulTransactionResponse;
    }
    if (result.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`Transaction FAILED: ${JSON.stringify(result)}`);
    }
    process.stdout.write(`  Waiting... (${i + 1}/30)\r`);
  }

  throw new Error("Transaction not confirmed within 60 seconds.");
}

// ─── Step 1: Upload WASM ───────────────────────────────────────────────────

async function uploadWasm(keypair: StellarSDK.Keypair): Promise<Buffer> {
  console.log("\n[1/2] Uploading WASM bytecode...");

  if (!fs.existsSync(WASM_PATH)) {
    throw new Error(
      `WASM not found at:\n  ${WASM_PATH}\n\nRun: npm run contract:build`
    );
  }

  const bytecode = fs.readFileSync(WASM_PATH);
  const operation = StellarSDK.Operation.uploadContractWasm({ wasm: bytecode });
  const result = await buildAndSend(keypair, operation);

  const wasmHash = result.returnValue!.bytes();
  console.log(`  WASM hash: ${wasmHash.toString("hex").slice(0, 16)}...`);
  return wasmHash;
}

// ─── Step 2: Deploy Contract ───────────────────────────────────────────────

async function deployContract(
  keypair: StellarSDK.Keypair,
  wasmHash: Buffer
): Promise<string> {
  console.log("\n[2/2] Deploying contract instance...");

  const operation = StellarSDK.Operation.createCustomContract({
    wasmHash,
    address: StellarSDK.Address.fromString(keypair.publicKey()),
    salt: StellarSDK.hash(Buffer.from(Date.now().toString())),
  });

  const result = await buildAndSend(keypair, operation);

  const contractAddress = StellarSDK.StrKey.encodeContract(
    StellarSDK.Address.fromScAddress(result.returnValue!.address()).toBuffer()
  );

  return contractAddress;
}

// ─── Main ──────────────────────────────────────────────────────────────────

async function main() {
  console.log("╔══════════════════════════════════════╗");
  console.log("║   StellarNexus — Deploy to Testnet   ║");
  console.log("╚══════════════════════════════════════╝");
  console.log(`RPC: ${RPC_URL}`);

  let keypair: StellarSDK.Keypair;

  if (process.env.DEPLOY_SECRET_KEY) {
    keypair = StellarSDK.Keypair.fromSecret(process.env.DEPLOY_SECRET_KEY);
    console.log(`\nUsing keypair: ${keypair.publicKey().slice(0, 8)}...`);
  } else {
    keypair = StellarSDK.Keypair.random();
    console.log(`\nGenerated ephemeral keypair:`);
    console.log(`  Public:  ${keypair.publicKey()}`);
    console.log(`  Secret:  ${keypair.secret()}  (save this!)`);
    await fundViaFriendbot(keypair.publicKey());
  }

  const wasmHash = await uploadWasm(keypair);
  const contractId = await deployContract(keypair, wasmHash);

  console.log("\n╔══════════════════════════════════════╗");
  console.log("║          Deployment Complete          ║");
  console.log("╚══════════════════════════════════════╝");
  console.log(`\nContract ID: ${contractId}`);
  console.log(`\nAdd to your .env file:`);
  console.log(`  VITE_CONTRACT_ID=${contractId}`);
  console.log(`\nExplorer: https://stellar.expert/explorer/testnet/contract/${contractId}`);

  if (process.env.WRITE_ENV === "true") {
    const envPath = path.resolve(__dirname, "../.env");
    const line = `\nVITE_CONTRACT_ID=${contractId}\n`;
    fs.appendFileSync(envPath, line);
    console.log(`\nWritten to .env`);
  }
}

main().catch((err) => {
  console.error("\nDeployment failed:", err.message ?? err);
  process.exit(1);
});
