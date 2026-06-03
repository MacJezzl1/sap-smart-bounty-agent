# Architecture

The agent is intentionally split into small pieces so the dry-run demo and live bounty run share the same control flow.

![Workflow](../assets/workflow.svg)

## Runtime Flow

```mermaid
flowchart TD
  A["Trigger: CLI goal"] --> B["Load config and budget"]
  B --> C["SAP registration/discovery"]
  C --> D["Synapse Sentinel touch"]
  D --> E["Smart planner ranks tools"]
  E --> F["Ace SERP search"]
  F --> G["Ace chat analysis"]
  G --> H["Ace image generation"]
  H --> I["Optional Ace video generation"]
  I --> J["SAP metrics / receipt"]
  J --> K["Markdown + JSON reports"]
```

## Main Modules

- `src/agent/AutonomousBountyAgent.ts`: orchestrates the end-to-end workflow.
- `src/agent/SmartPlanner.ts`: ranks SAP candidates, chooses service calls, and builds prompts.
- `src/agent/BountyScorer.ts`: scores bounty readiness across SAP, Ace, x402, budget, evidence, and live proof.
- `src/agent/BudgetGuard.ts`: tracks live or estimated USDC spend and blocks over-budget runs.
- `src/services/SapGateway.ts`: wraps SAP SDK registration, discovery, Sentinel, and metrics calls.
- `src/services/AceDataCloudGateway.ts`: wraps Ace Data Cloud SDK calls and dry-run fixtures.
- `src/services/PaymentProbe.ts`: requests x402 price quotes without paying first.
- `src/services/x402Providers.ts`: Node wallet adapters for Ace's x402 payment handler.

## Live vs Dry Run

Dry run is deterministic and free. Live mode activates only when `AGENT_MODE=live` or the CLI receives `--live`.

The code is written so live-only integrations fail gracefully with explicit receipt fields instead of hiding missing keys.

## GitHub Presentation

The `assets/` folder contains SVG visuals used by the README and showcase docs:

- `hero.svg`
- `workflow.svg`
- `scorecard.svg`
- `terminal-demo.svg`
- `anime-agent.svg`
