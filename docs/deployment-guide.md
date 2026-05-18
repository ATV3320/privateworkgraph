# Deployment Guide

## Wave 1 Recommended Path: Local

Wave 1 is optimized for a local-first demo using Hardhat and CoFHE mocks. This is the expected judge/demo path.

Install dependencies:

```bash
pnpm install
```

Compile contracts:

```bash
pnpm contracts:compile
```

Run tests:

```bash
pnpm contracts:test
```

Start the local chain:

```bash
pnpm contracts:node
```

Deploy to local Hardhat. This also exports contract addresses and ABIs to the shared package:

```bash
pnpm contracts:deploy:local
```

If needed, regenerate shared exports manually:

```bash
pnpm contracts:export
```

Start the web app:

```bash
pnpm web:dev
```

Optional demo seed:

```bash
pnpm demo:seed
```

The seed command runs the full Wave 1 agreement flow and prints the public escrow amount plus the decrypted freelancer total earned value from the local CoFHE mock environment.

After seeding, open `/app/agreement/1` in the web app. Agreement #1 is already complete after the seed script, so use it to inspect status and decrypt private values. Create a new agreement if you want to manually click each lifecycle action. The `/app` dashboard displays the generated demo client and freelancer addresses so the local role switch is explicit.

## Full Wave 1 Flow

Manual flow:

1. Client creates an agreement with a CoFHE encrypted milestone amount.
2. Freelancer accepts.
3. Client approves `MockUSDC` for the escrow contract.
4. Client funds escrow with public `MockUSDC`.
5. Freelancer submits work proof URI/hash.
6. Client encrypts private rating and approves work.
7. Escrow releases public `MockUSDC` to freelancer.
8. Registry issues credential and updates encrypted total earned.
9. Public profile shows completed count only.
10. Freelancer private dashboard decrypts total earned.

Seeded shortcut:

```bash
pnpm contracts:deploy:local
pnpm demo:seed
pnpm web:dev
```

Then open `/app/agreement/1`.

Use an injected wallet connected to:

```text
Chain ID: 31337
RPC URL: http://127.0.0.1:8545
```

## Web Environment

Local web values are public frontend settings:

```bash
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
NEXT_PUBLIC_WORK_ESCROW_ADDRESS=
NEXT_PUBLIC_CREDENTIAL_REGISTRY_ADDRESS=
NEXT_PUBLIC_MOCK_USDC_ADDRESS=
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
```

`NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` is optional. For the local path, an injected wallet is enough.

### Web Key Reference

| Key | Local value | Required locally? | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_CHAIN_ID` | `31337` | Yes | Local Hardhat chain id. |
| `NEXT_PUBLIC_RPC_URL` | `http://127.0.0.1:8545` | Yes | Local Hardhat RPC. |
| `NEXT_PUBLIC_WORK_ESCROW_ADDRESS` | empty | No | Generated shared address is used when empty. Populate to override. |
| `NEXT_PUBLIC_CREDENTIAL_REGISTRY_ADDRESS` | empty | No | Generated shared address is used when empty. Populate to override. |
| `NEXT_PUBLIC_MOCK_USDC_ADDRESS` | empty | No | Generated shared address is used when empty. Populate to override. |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | empty | No | Injected wallet is the supported local path. |

## Demo Accounts

Use the local Hardhat accounts printed by `pnpm contracts:node`. The generated deployment also exposes the demo roles in `packages/shared/src/generated/addresses.ts`.

Default local roles:

| Role | Address |
| --- | --- |
| Client | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` |
| Freelancer | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` |

The private keys printed by Hardhat are public development keys. Use them only on the local chain and never send real funds to them.

## Optional Bonus: Testnet

Testnet deployment is not required for Wave 1. If used, it is environment-based and depends on available RPCs, a funded deployer, and explorer API keys.

Contract deployment environment values:

```bash
PRIVATE_KEY=
RPC_URL=
ETHERSCAN_API_KEY=
BASE_SEPOLIA_RPC_URL=
ARB_SEPOLIA_RPC_URL=
BASESCAN_API_KEY=
ARBISCAN_API_KEY=
```

### Contract Key Reference

| Key | Required locally? | Required for testnet? | Notes |
| --- | --- | --- | --- |
| `PRIVATE_KEY` | No | Yes | Funded testnet deployer private key. Never commit it. |
| `RPC_URL` | No | Depends | Generic RPC override. Local defaults to `http://127.0.0.1:8545`. |
| `ETHERSCAN_API_KEY` | No | Optional | Explorer verification for Ethereum Sepolia. |
| `BASE_SEPOLIA_RPC_URL` | No | Optional | Base Sepolia RPC if deploying there. |
| `ARB_SEPOLIA_RPC_URL` | No | Optional | Arbitrum Sepolia RPC if deploying there. |
| `BASESCAN_API_KEY` | No | Optional | Base explorer verification. |
| `ARBISCAN_API_KEY` | No | Optional | Arbitrum explorer verification. |

Add Fhenix-specific values only if the selected official CoFHE starter/docs require them for the target network.

After a testnet deploy, export or copy the deployed addresses into the web environment for that network. Keep the Wave 1 privacy boundary clear: `MockUSDC` escrow transfers remain public, while the encrypted milestone amount and encrypted total earned are the CoFHE-backed privacy features.
