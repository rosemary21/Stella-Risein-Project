# StellarNexus

A decentralized message board built on the Stellar blockchain — post short messages stored permanently via a Soroban smart contract, with multi-wallet support and real-time event streaming.

---

## Deployed Resources

| Resource | Details |
|---|---|
| **Contract ID** | `CCIZPW5FFRM66BZZDZCO5MXFQN4B5KFVZM5UF7JGYUNIZRFRHEVHMQGY` |
| **Network** | Stellar Testnet (Protocol 25) |
| **Contract Explorer** | [stellar.expert → contract](https://stellar.expert/explorer/testnet/contract/CCIZPW5FFRM66BZZDZCO5MXFQN4B5KFVZM5UF7JGYUNIZRFRHEVHMQGY) |
| **Sample Transaction** | [91a4bbe5...](https://stellar.expert/explorer/testnet/tx/91a4bbe57466542cb19ff423b05822d34ea47f996c2512f6d341f6c61c95e859) |
| **Live Demo** | [stellar-nexus-alpha.vercel.app](https://stellar-nexus-alpha.vercel.app) |

---

## Wallet Selection Modal

When you click **Connect Wallet**, a modal appears with all supported wallet options:

```
┌─────────────────────────────────┐
│      Select your wallet         │
├─────────────────────────────────┤
│  🦊  Freighter                  │
│  🌐  Albedo                     │
│  🐂  xBull                      │
│  🦞  LOBSTR                     │
│  🌸  Hana                       │
└─────────────────────────────────┘
sample screenshot: docs/walletoption.png
```

---

## Project Structure

```
stellar-nexus/
├── contracts/
│   └── nexus_store/
│       ├── Cargo.toml              # soroban-sdk 25.1.1
│       └── src/
│           └── lib.rs              # set_message · get_message · get_count
│
├── scripts/
│   └── deploy.ts                   # Friendbot fund → upload WASM → deploy
│
├── src/
│   ├── types/
│   │   └── index.ts                # Shared TypeScript types & error codes
│   │
│   ├── lib/
│   │   ├── stellar.ts              # RPC server singleton + helpers
│   │   └── walletKit.ts            # StellarWalletsKit singleton, connect, sign
│   │
│   ├── hooks/
│   │   ├── useWallet.ts            # Connect/disconnect + 4 error classifications
│   │   ├── useContract.ts          # simulate → sign → submit → poll
│   │   └── useEvents.ts            # 5-second cursor-based event polling
│   │
│   ├── components/
│   │   ├── WalletPanel.tsx         # Connect button + address display
│   │   ├── MessageBoard.tsx        # Post / read message form
│   │   ├── EventFeed.tsx           # Live Events list
│   │   └── TransactionStatus.tsx   # TX lifecycle banner
│   │
│   ├── App.tsx                     # Root layout + hook wiring
│   └── index.css                   # Tailwind base styles
│
├── .env                            # VITE_CONTRACT_ID=C...
├── vite.config.ts
└── package.json
```

---

## Quick Start

### 1. Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Rust](https://rustup.rs) + `wasm32-unknown-unknown` target
- [Freighter](https://freighter.app) browser extension (or Albedo / xBull / LOBSTR / Hana)

```bash
rustup target add wasm32-unknown-unknown
```

### 2. Install dependencies

```bash
cd stellar-nexus
npm install
```

### 3. Build and test the Soroban contract

```bash
npm run contract:test    # run unit tests
npm run contract:build   # compile to WASM
```

### 4. Deploy to testnet

```bash
npm run deploy
```

The script auto-generates a keypair, funds it via Friendbot, uploads the WASM, and deploys the contract. Copy the output contract ID into a `.env` file:

```bash
cp .env.example .env
# Edit .env and paste:
# VITE_CONTRACT_ID=C...
```

> Already deployed? The contract is live at:
> `CCIZPW5FFRM66BZZDZCO5MXFQN4B5KFVZM5UF7JGYUNIZRFRHEVHMQGY`

### 5. Fund your wallet on testnet

Your wallet needs testnet XLM before signing transactions:

```
https://friendbot.stellar.org/?addr=YOUR_WALLET_ADDRESS
```

Or use the [Stellar Laboratory](https://laboratory.stellar.org/#account-creator?network=test).

### 6. Configure Freighter for Testnet

1. Open the **Freighter** extension
2. Click the network name at the top → select **Test SDF Network**
3. If Testnet is not listed: **Settings → Preferences → Show Testnet** → enable it

### 7. Start the frontend

```bash
npm run dev
# → http://localhost:5173
```

### 8. Try it out

1. Open `http://localhost:5173`
2. Click **Connect Wallet** → select Freighter
3. When Freighter asks *"localhost wants to connect"* → click **Connect**
4. Type a message and click **Post Message**
5. Approve in your wallet → watch the status banner: `simulating → signing → pending → confirmed`
6. See your message appear in **Your Current Message**
7. Within 5 seconds, the on-chain event appears in **Live Events**

---

## Contract Interface

```rust
// Write (requires wallet signature)
set_message(author: Address, text: String)

// Read (simulation only, no signature needed)
get_message(author: Address) -> String
get_count(author: Address) -> u32
```

Events emitted on `set_message`:
- Topics: `["message", "set"]`
- Value: `(author: Address, text: String)`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart contract | Soroban (Rust) · soroban-sdk 25.1.1 · Stellar Testnet Protocol 25 |
| Wallet integration | @creit.tech/stellar-wallets-kit 1.9.5 |
| Stellar SDK | @stellar/stellar-sdk 14.5.0 |
| Frontend | Vite + React 18 + TypeScript |
| Styling | Tailwind CSS v3 |
| Hosting | Vercel |

---

## Error Handling

The app classifies and displays four wallet error types in plain English:

| Code | When it appears |
|---|---|
| `WALLET_NOT_FOUND` | Extension not installed or unavailable |
| `USER_REJECTED` | User cancelled the wallet prompt |
| `INSUFFICIENT_BALANCE` | Not enough XLM to pay fees |
| `NETWORK_MISMATCH` | Wallet is on Mainnet, not Testnet |

---

## Troubleshooting

**"Account not found: G..."**
Your wallet address has never received testnet XLM. Fund it via Friendbot (Step 5 above).

**"Freighter is set to Main Net"**
Switch Freighter to Test SDF Network (Step 6 above).

**"localhost is not currently connected to Freighter"**
After switching networks, Freighter resets site permissions. Click **Disconnect** in the app, then **Connect Wallet** again and approve the connection prompt.

**"Bad union switch: 4" during deploy**
The soroban-sdk version doesn't match the testnet protocol. Ensure `Cargo.toml` uses `soroban-sdk = "25.1.1"` and `package.json` uses `@stellar/stellar-sdk` 14.x.

**Live Events not loading**
Soroban RPC requires either `cursor` or `startLedger` on every `getEvents` call. The hook handles this automatically by fetching the latest ledger on the first poll.

---

## Network

All activity is on **Stellar Testnet** — no real funds involved.

| Endpoint | URL |
|---|---|
| RPC | `https://soroban-testnet.stellar.org` |
| Horizon | `https://horizon-testnet.stellar.org` |
| Explorer | `https://stellar.expert/explorer/testnet` |
| Friendbot | `https://friendbot.stellar.org` |
