# Build Checklist

## Phase 1: CoFHE Smoke Test First

- [x] Read Wave 1 architecture and success criteria.
- [x] Confirm current official Fhenix package names and syntax.
- [x] Confirm CoFHE SDK uses `@cofhe/sdk`, `@cofhe/hardhat-plugin`, `@fhenixprotocol/cofhe-contracts`.
- [x] Scaffold pnpm monorepo.
- [x] Compile minimal CoFHE smoke contract.
- [x] Pass minimal CoFHE smoke test.

## Phase 2: Contracts

- [x] Implement `MockUSDC.sol`.
- [x] Implement `WorkCredentialRegistry.sol`.
- [x] Implement `ConfidentialWorkEscrow.sol`.
- [x] Add deployment script.
- [x] Add generated ABI/address export script.
- [x] Pass contract tests with CoFHE mocks.

## Phase 3: Frontend

- [x] Add injected wallet local flow.
- [x] Add contract read/write helpers.
- [x] Add CoFHE client helper.
- [x] Add create agreement screen.
- [x] Add agreement detail screen.
- [x] Add client and freelancer dashboards.
- [x] Add public profile.
- [x] Add `/app/verify` as stretch or Wave 2 placeholder.
- [x] Add seeded agreement shortcut and demo account display.

## Phase 4: Polish

- [x] Update README.
- [x] Update architecture diagram.
- [x] Add local demo instructions.
- [x] Add 2-minute demo script.
- [x] Document testnet setup as bonus only.

## Verification

- [x] `pnpm install`
- [x] `pnpm contracts:compile`
- [x] `pnpm contracts:test`
- [x] `pnpm --filter @confidential-workgraph/contracts seed:hardhat`
- [x] `pnpm contracts:deploy:local` against a background localhost Hardhat node
- [x] `pnpm demo:seed` against a background localhost Hardhat node
- [x] `pnpm typecheck`
- [x] `pnpm lint`
- [x] `pnpm web:build`
