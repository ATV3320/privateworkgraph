# 2-Minute Demo Script

## Setup Line

"Confidential WorkGraph is a Wave 1 local-first demo for encrypted work agreements. It uses Fhenix CoFHE mocks locally so we can show encrypted contract values reliably during the hackathon."

## 0:00-0:20 - Problem

"Freelancers need credible work history and income records, but public blockchains expose too much: client relationships, payment size, and work history. The goal is not to make every payment private in Wave 1. The goal is to show the core private-state building block."

## 0:20-0:45 - Create Agreement

"The client connects with an injected local wallet, creates a work agreement, and enters a milestone amount. That amount is encrypted through the CoFHE path before it reaches contract state. The agreement itself and its status are public, but the milestone amount is stored as encrypted CoFHE state."

## 0:45-1:10 - Escrow Funding

"For the demo payment rail, we use `MockUSDC`. This is intentionally public: minting, approvals, transfers, and balances are visible. It proves the escrow lifecycle, but we are not claiming fully private payments in Wave 1."

## 1:10-1:35 - Complete Work

"The freelancer accepts and the client approves completion. The escrow status changes publicly, and the credential registry updates the freelancer's work record. The completed count is public, while total earned is maintained as encrypted CoFHE state."

## 1:35-2:00 - Close

"The Wave 1 result is a working local demo: agreement lifecycle, public demo escrow, and real CoFHE encrypted milestone and total-earned values using mocks. Testnet deployment is a bonus path controlled by environment variables, while the main demo path is local Hardhat plus injected wallet."

## Commands To Run Before Demo

```bash
pnpm install
pnpm contracts:compile
pnpm contracts:test
pnpm contracts:node
pnpm contracts:deploy:local
pnpm demo:seed
pnpm web:dev
```

Run `pnpm contracts:node` in its own terminal, then run deploy, seed, and web commands from separate terminals as needed. `pnpm contracts:deploy:local` and `pnpm demo:seed` both refresh generated shared exports.

## Fast UI Path

After `pnpm demo:seed`, open `/app/agreement/1` from the app dashboard.

- Agreement #1 is already accepted, funded, submitted, approved, and credentialed by the seed script.
- Connect the demo client or freelancer account to view party details and decrypt the milestone amount.
- Connect the demo freelancer account and open `/app/private-profile` to decrypt total earned.
- Use a newly created agreement, not seeded Agreement #1, if you want to manually click accept, fund, submit, and approve.
- Public viewers only see agreement status and public profile counts, not salary or total earned.
