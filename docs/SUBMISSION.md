# Submission Checklist

Use this file to prepare the public bounty post.

## Demo Script

1. Show the repo and run `npm run demo`.
2. Open `reports/latest.md` and point to the bounty readiness score.
3. Explain the trigger to execution to payment path:
   - Trigger: CLI goal.
   - Discovery: SAP tool scan and Sentinel receipt.
   - Execution: Ace SERP, chat analysis, image generation, optional video.
   - Payment: x402 quote/payment handler in live mode, budget guard before spend.
   - Score: readiness checks show what is demo-ready and what is live-ready.
4. Show the README visuals and `docs/SHOWCASE.md`.
5. For live proof, run `npm run live` after configuring `.env`.
6. Show any SAP transaction signatures or x402 settlement headers captured in the report.

## X Post Template

Built an autonomous SAP + Ace Data Cloud agent for the OOBE bounty.

It discovers tools on Synapse Agent Protocol, touches Synapse Sentinel, runs a 3-service Ace workflow, supports x402 payment settlement with a budget guard, and writes a bounty readiness scorecard.

Category: Ace Data Cloud Usage and SAP Payment Volume
GitHub: <repo-url>
Demo: <video-url>

@OOBEonSol @AceDataCloud

## Live Setup Checklist

- SAP RPC key configured in `SAP_RPC_URL`.
- SAP agent wallet keypair exists at `SAP_KEYPAIR_PATH`.
- Ace Data Cloud token or x402 wallet configured.
- Wallet funded with enough USDC for chosen network.
- `MAX_RUN_BUDGET_USDC` set to a value you are comfortable spending.
- `npm run live` completes and writes a report.
