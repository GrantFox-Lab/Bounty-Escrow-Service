# bounty-escrow-app

A Node.js/TypeScript backend service designed to act as an automated arbiter for Soroban escrow contracts.

## Features
- Connects to the Stellar Testnet via the Soroban RPC.
- Uses `@stellar/stellar-sdk` to simulate, sign, and submit contract invocations.
- Contains the `EscrowService` class with `releaseEscrow` and `refundEscrow` functions.

## Setup
```bash
npm install
npm run build
```

## Environment Variables
Create a `.env` file:
```
ARBITER_SECRET_KEY=S...
```
