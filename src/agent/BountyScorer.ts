import type { BountyScore, BountyScoreCheck, RunReport } from "../types.js";

type PartialReport = Pick<RunReport, "mode" | "sap" | "services" | "budget">;

export class BountyScorer {
  score(report: PartialReport): BountyScore {
    const checks: BountyScoreCheck[] = [
      this.checkSapRegistration(report),
      this.checkSapDiscovery(report),
      this.checkSentinel(report),
      this.checkAceDiversity(report),
      this.checkX402(report),
      this.checkBudget(report),
      this.checkEvidence(report),
      this.checkLiveProof(report)
    ];
    const total = checks.reduce((sum, check) => sum + check.points, 0);
    const maxTotal = checks.reduce((sum, check) => sum + check.maxPoints, 0);
    const percentage = Math.round((total / maxTotal) * 100);

    return {
      total,
      maxTotal,
      percentage,
      rating: ratingFor(report.mode, percentage),
      checks
    };
  }

  private checkSapRegistration(report: PartialReport): BountyScoreCheck {
    return check({
      id: "sap-registration",
      label: "SAP agent registration path",
      passed: report.sap.registration.status === "success",
      partial: report.sap.registration.status === "skipped",
      maxPoints: 12,
      details:
        report.sap.registration.status === "success"
          ? "Registration step completed or dry-run receipt exists."
          : "Live registration needs SAP_RPC_URL and SAP_KEYPAIR_PATH."
    });
  }

  private checkSapDiscovery(report: PartialReport): BountyScoreCheck {
    return check({
      id: "sap-discovery",
      label: "SAP tool discovery",
      passed: report.sap.discovery.status === "success",
      partial: false,
      maxPoints: 12,
      details: "The planner uses discovered candidates before selecting Ace services."
    });
  }

  private checkSentinel(report: PartialReport): BountyScoreCheck {
    return check({
      id: "synapse-sentinel",
      label: "Synapse Sentinel interaction",
      passed: report.sap.sentinel.status === "success",
      partial: report.sap.sentinel.status === "skipped",
      maxPoints: 10,
      details: "Sentinel profile touch is recorded as a separate SAP receipt."
    });
  }

  private checkAceDiversity(report: PartialReport): BountyScoreCheck {
    const serviceCount = new Set(report.services.filter((service) => service.status === "success").map((service) => service.service)).size;
    const points = Math.min(24, serviceCount * 8);
    return {
      id: "ace-service-diversity",
      label: "Ace Data Cloud service diversity",
      status: serviceCount >= 3 ? "passed" : serviceCount > 0 ? "partial" : "missing",
      points,
      maxPoints: 24,
      details: `${serviceCount} distinct Ace service family/families completed.`
    };
  }

  private checkX402(report: PartialReport): BountyScoreCheck {
    const quoted = report.services.filter((service) => service.quote?.status === "quoted" || service.quote?.status === "dry-run").length;
    const points = Math.min(14, quoted * 5);
    return {
      id: "x402-readiness",
      label: "x402 payment readiness",
      status: quoted >= 3 ? "passed" : quoted > 0 ? "partial" : "missing",
      points,
      maxPoints: 14,
      details: `${quoted} service call(s) include x402 quote or dry-run payment receipt.`
    };
  }

  private checkBudget(report: PartialReport): BountyScoreCheck {
    const withinBudget = report.budget.spentUsdc <= report.budget.maxUsdc;
    return check({
      id: "budget-guard",
      label: "Budget guard",
      passed: withinBudget,
      partial: report.budget.estimatedUsdc <= report.budget.maxUsdc,
      maxPoints: 10,
      details: `${report.budget.spentUsdc.toFixed(6)} USDC reserved against ${report.budget.maxUsdc.toFixed(6)} USDC max.`
    });
  }

  private checkEvidence(report: PartialReport): BountyScoreCheck {
    const serviceReceipts = report.services.filter((service) => service.status === "success").length;
    return check({
      id: "evidence-report",
      label: "Submission evidence report",
      passed: serviceReceipts >= 3,
      partial: serviceReceipts > 0,
      maxPoints: 8,
      details: `${serviceReceipts} successful service receipt(s) can be shown in the demo.`
    });
  }

  private checkLiveProof(report: PartialReport): BountyScoreCheck {
    const hasTx = report.services.some((service) => Boolean(service.txHash)) || Boolean(report.sap.registration.txSignature);
    const hasLiveQuote = report.services.some((service) => service.quote?.status === "quoted");
    return check({
      id: "live-proof",
      label: "Live on-chain proof",
      passed: report.mode === "live" && (hasTx || hasLiveQuote),
      partial: report.mode === "live",
      maxPoints: 10,
      details:
        report.mode === "live"
          ? "Live mode can attach SAP signatures, x402 tx hashes, or live payment quotes."
          : "Dry-run mode is demo-ready; live proof requires funded wallets and SAP RPC."
    });
  }
}

function check(input: {
  id: string;
  label: string;
  passed: boolean;
  partial: boolean;
  maxPoints: number;
  details: string;
}): BountyScoreCheck {
  const status = input.passed ? "passed" : input.partial ? "partial" : "missing";
  return {
    id: input.id,
    label: input.label,
    status,
    points: status === "passed" ? input.maxPoints : status === "partial" ? Math.ceil(input.maxPoints / 2) : 0,
    maxPoints: input.maxPoints,
    details: input.details
  };
}

function ratingFor(mode: string, percentage: number): BountyScore["rating"] {
  if (mode === "live" && percentage >= 80) return "live-ready";
  if (percentage >= 70) return "demo-ready";
  return "needs-work";
}
