<p align="center">
  <img src="assets/hero.svg" alt="SAP Smart Bounty Agent banner" width="100%">
</p>

<p align="center">
  <a href="https://github.com/MacJezzl1/sap-smart-bounty-agent/actions/workflows/ci.yml"><img src="https://github.com/MacJezzl1/sap-smart-bounty-agent/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6" alt="TypeScript strict">
  <img src="https://img.shields.io/badge/SAP-discovery-58f2c2" alt="SAP discovery">
  <img src="https://img.shields.io/badge/x402-ready-f2c94c" alt="x402 ready">
  <img src="https://img.shields.io/badge/Ace_Data_Cloud-3_services-66a6ff" alt="Ace Data Cloud three services">
</p>

# SAP Smart Bounty Agent

Autonomous TypeScript agent for the OOBE Protocol + Ace Data Cloud bounty. It shows a complete trigger to execution to payment workflow while staying safe to demo without funded wallets.

<p align="center">
  <img src="assets/workflow.svg" alt="Autonomous workflow diagram" width="100%">
</p>

## Why It Looks Good To Judges

- **Autonomous flow:** trigger, SAP discovery, Sentinel touch, planning, Ace service execution, x402 payment probe, scoring, and report writing.
- **Real bounty mapping:** every requirement has a corresponding module or receipt.
- **Three Ace services by default:** Google SERP search, OpenAI-compatible chat analysis, and image generation.
- **Budget guard:** live runs estimate or probe x402 cost before spending.
- **Showcase assets:** README visuals, animated mascot, terminal preview, sample report, and submission checklist.
- **CI-backed:** GitHub Actions runs install, typecheck, tests, build, and demo.

## Quick Demo

```bash
npm install
npm run demo
```

The demo uses deterministic dry-run data and writes `reports/latest.md`. No API key, wallet, or on-chain spend is required.

<p align="center">
  <img src="assets/terminal-demo.svg" alt="Terminal demo preview" width="88%">
</p>

## New Feature: Bounty Readiness Score

Every run now receives a scorecard across SAP registration, SAP discovery, Synapse Sentinel, Ace service diversity, x402 readiness, budget safety, evidence quality, and live proof.

<p align="center">
  <img src="assets/scorecard.svg" alt="Bounty readiness scorecard" width="88%">
</p>

The dry-run mode can reach `demo-ready`. Live mode can reach `live-ready` after SAP RPC, funded x402 wallet, and settlement receipts are configured.

See [`docs/SAMPLE_REPORT.md`](docs/SAMPLE_REPORT.md) for a GitHub-readable sample output.

## Anime-Style Agent Mascot

The repo now includes a friendly animated mascot for the GitHub showcase. It is original vector art, stored in the repo, and safe to display in the README.

<p align="center">
  <img src="assets/anime-agent.svg" alt="Anime-style smart bounty agent mascot" width="70%">
</p>

## Live Run

1. Copy `.env.example` to `.env`.
2. Add either `ACEDATACLOUD_API_TOKEN` or x402 wallet settings.
3. Add `SAP_RPC_URL` and `SAP_KEYPAIR_PATH` for live SAP registration/discovery.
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
| Complete automated workflow | `AutonomousBountyAgent.run()` performs trigger, discovery, plan, execution, payment probe, service calls, scoring, and receipt writing. |
| x402 payment workflow | `AceDataCloudGateway` wires Ace's SDK to `@acedatacloud/x402-client` in live mode. |
| At least 3 Ace services | Search, chat, and image generation are enabled by default. Video is optional via `npm run demo:video` or `INCLUDE_VIDEO=true`. |
| Synapse Sentinel used | `SapGateway.touchSentinel()` fetches or simulates the Sentinel profile receipt. |
| Demo and GitHub post ready | See `docs/SUBMISSION.md` and `docs/SHOWCASE.md`. |

## Useful Commands

```bash
npm run test
npm run typecheck
npm run build
npm run demo
npm run demo:video
```

## Project Map

| Path | Purpose |
| --- | --- |
| `src/agent/AutonomousBountyAgent.ts` | End-to-end workflow orchestration. |
| `src/agent/BountyScorer.ts` | Bounty readiness scorecard feature. |
| `src/services/SapGateway.ts` | SAP registration, discovery, Sentinel, and metrics. |
| `src/services/AceDataCloudGateway.ts` | Ace service calls with dry-run and live support. |
| `src/services/PaymentProbe.ts` | x402 quote probe before live spending. |
| `assets/` | GitHub banners, workflow art, scorecard, mascot, and terminal preview. |
| `docs/` | Architecture, showcase, sample report, and submission guide. |

## Safety Notes

Do not commit `.env`, private keys, generated key files, or runtime reports. The repo ignores `keys/`, `.env*`, `reports/*.json`, and `reports/latest.md` by default.
