# StellarNexus

A Yellow Belt Stellar dApp — Soroban message board with multi-wallet support, smart contract deployment, and real-time event handling.

## What You'll Learn

- StellarWalletsKit multi-wallet integration (Freighter, Albedo, xBull, LOBSTR, Hana)
- Error handling: wallet not found, user rejected, insufficient balance
- Deploying a Soroban contract to testnet
- Calling contract functions from the frontend (read + write)
- Reading and writing persistent data in a contract
- Event listening and state synchronization (5s Horizon poll)
- Transaction status tracking: simulating → signing → pending → success/failed

## Project Structure

```
stellar-nexus/
├── contracts/nexus_store/    ← Soroban Rust contract
│   ├── Cargo.toml
│   └── src/lib.rs            set_message · get_message · get_count
├── scripts/
│   └── deploy.ts             Upload WASM + deploy to testnet
├── src/
│   ├── types/index.ts        Shared TypeScript types
│   ├── lib/
│   │   ├── stellar.ts        RPC server singleton + utilities
│   │   └── walletKit.ts      StellarWalletsKit singleton
│   ├── hooks/
│   │   ├── useWallet.ts      Connect/disconnect + error classification
│   │   ├── useContract.ts    simulate → sign → submit → poll
│   │   └── useEvents.ts      5-second cursor-based event polling
│   └── components/
│       ├── WalletPanel.tsx
│       ├── MessageBoard.tsx
│       ├── TransactionStatus.tsx
│       └── EventFeed.tsx
```

## Quick Start

### 1. Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Rust](https://rustup.rs) + `wasm32-unknown-unknown` target
- A Stellar wallet browser extension ([Freighter](https://freighter.app) recommended)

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
# Outputs: VITE_CONTRACT_ID=C...
```

Copy the contract ID into a `.env` file:

```bash
cp .env.example .env
# Edit .env and set VITE_CONTRACT_ID=C...
```

### 5. Start the frontend

```bash
npm run dev
# → http://localhost:5173
```

### 6. Try it out

1. Open `http://localhost:5173`
2. Click **Connect Wallet** — select Freighter (on Testnet network)
3. Type a message and click **Post Message**
4. Approve in your wallet → watch status: simulating → signing → pending → confirmed
5. See your message appear in **Your Current Message**
6. Within 5 seconds, the event appears in **Live Events**

## Contract Interface

```rust
// Write (requires wallet signature)
set_message(author: Address, text: String)

// Read (simulation only, no signature needed)
get_message(author: Address) -> String
get_count() -> u32
```

Events emitted on `set_message`:
- Topics: `["message", "set"]`
- Value: `(author: Address, text: String)`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart contract | Soroban (Rust) on Stellar testnet |
| Wallet integration | @creit-tech/stellar-wallets-kit |
| Stellar SDK | @stellar/stellar-sdk v13 |
| Frontend | Vite + React 18 + TypeScript |
| Styling | Tailwind CSS v3 |

## Network

All activity is on **Stellar Testnet** — no real funds involved.
Get free testnet XLM: https://laboratory.stellar.org/#account-creator
