# SAP Smart Bounty Agent

Autonomous TypeScript agent for the OOBE Protocol + Ace Data Cloud bounty. It is built to show a complete trigger to execution to payment workflow while staying safe to demo without funded wallets.

## What It Does

- Discovers SAP/Synapse tools and touches the Synapse Sentinel agent.
- Runs three Ace Data Cloud service families: Google SERP search, OpenAI-compatible chat, and image generation.
- Supports x402 payment workflows through `@acedatacloud/x402-client` when a funded wallet is configured.
- Adds a budget guard so the agent probes or estimates costs before live calls.
- Writes a run receipt and bounty-ready walkthrough report.
- Ships with dry-run mode, tests, CI, and a submission checklist.

## Quick Demo

```bash
npm install
npm run demo
```

The demo uses deterministic dry-run data and writes `reports/latest.md`. No API key, wallet, or on-chain spend is required.

## Live Run

1. Copy `.env.example` to `.env`.
2. Add either `ACEDATACLOUD_API_TOKEN` or x402 wallet settings.
3. Add `SAP_RPC_URL` and `SAP_KEYPAIR_PATH` if you want live SAP registration and discovery.
4. Run:

```bash
npm run live
```

For x402 on Base, set `X402B_BASE_PAYER_PRIVATE_KEY` for a wallet funded with USDC. For metered chat endpoints, run the Ace Data Cloud Permit2 approval once before choosing `X402_PREFER_SCHEME=upto`.

## Bounty Requirement Map

| Requirement | Implementation |
| --- | --- |
| Registered on SAP mainnet | `SapGateway.registerAgent()` uses the SAP SDK when `SAP_KEYPAIR_PATH` and `SAP_RPC_URL` are configured. |
| Discover tools through SAP | `SapGateway.discoverTools()` scans SAP capabilities and ranks candidates. |
| Complete automated workflow | `AutonomousBountyAgent.run()` performs trigger, discovery, plan, execution, payment probe, service calls, and receipt writing. |
| x402 payment workflow | `AceDataCloudGateway` wires Ace's SDK to `@acedatacloud/x402-client` in live mode. |
| At least 3 Ace services | Search, chat, and image generation are enabled by default. Video is optional via `INCLUDE_VIDEO=true`. |
| Synapse Sentinel used | `SapGateway.touchSentinel()` fetches or simulates the Sentinel profile receipt. |
| Demo and GitHub post ready | See `docs/SUBMISSION.md`. |

## Useful Commands

```bash
npm run test
npm run typecheck
npm run build
npm run demo
```

## Safety Notes

Do not commit `.env`, private keys, or generated key files. The repo ignores `keys/`, `.env*`, and runtime receipts by default.
