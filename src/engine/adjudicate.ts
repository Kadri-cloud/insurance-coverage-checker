import { CATALOG_BY_ID } from "@/data/catalog";
import { fmtAED, round2 } from "./format";
import type {
  Adjudication,
  CategoryBenefit,
  CategoryId,
  Clause,
  Decision,
  MathLine,
  Patient,
  Policy,
  RxLine,
  TraceStep,
} from "./types";

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  consultation: "Consultations",
  pharmacy: "Prescribed medicines",
  diagnostics: "Diagnostics & laboratory",
  imaging: "Imaging",
  physiotherapy: "Physiotherapy",
  maternity: "Maternity",
  preventive: "Preventive services",
  dental: "Dental",
};

/** Mutable per-run limit state, consumed in prescription order. */
type LimitState = {
  annualRemaining: number;
  subRemaining: Partial<Record<CategoryId, number>>;
  sessionsRemaining: Partial<Record<CategoryId, number>>;
  /** Co-payment already charged in each category on this prescription (per-encounter caps). */
  copayUsed: Partial<Record<CategoryId, number>>;
};

function initLimits(patient: Patient, policy: Policy): LimitState {
  const state: LimitState = {
    annualRemaining: Math.max(0, policy.annualLimit - patient.utilization.annualUsed),
    subRemaining: {},
    sessionsRemaining: {},
    copayUsed: {},
  };
  for (const [cat, benefit] of Object.entries(policy.categories) as [
    CategoryId,
    CategoryBenefit,
  ][]) {
    if (benefit.annualSubLimit != null) {
      state.subRemaining[cat] = Math.max(
        0,
        benefit.annualSubLimit - (patient.utilization.categoryUsed[cat] ?? 0),
      );
    }
    if (benefit.sessionLimitPerYear != null) {
      state.sessionsRemaining[cat] = Math.max(
        0,
        benefit.sessionLimitPerYear - (patient.utilization.sessionsUsed[cat] ?? 0),
      );
    }
  }
  return state;
}

export function adjudicate(
  lines: RxLine[],
  unmatched: string[],
  patient: Patient,
  policy: Policy,
  asOf: string,
): Adjudication {
  const limits = initLimits(patient, policy);
  const decisions = lines.map((line) => decide(line, patient, policy, asOf, limits));

  const totals = decisions.reduce(
    (acc, d) => {
      acc.gross = round2(acc.gross + d.grossAmount);
      acc.insurer = round2(acc.insurer + d.insurerPays);
      acc.patient = round2(acc.patient + d.patientPays);
      if (d.pendingApproval) acc.pendingCount += 1;
      if (d.pendingApproval || d.alternative) acc.actionCount += 1;
      return acc;
    },
    { gross: 0, insurer: 0, patient: 0, pendingCount: 0, actionCount: 0 },
  );

  return { patient, policy, asOf, decisions, unmatched, totals };
}

function decide(
  line: RxLine,
  patient: Patient,
  policy: Policy,
  asOf: string,
  limits: LimitState,
): Decision {
  const { item, qty } = line;
  const gross = round2(item.unitPrice * qty);
  const trace: TraceStep[] = [];
  const citedRefs: string[] = [];
  const math: MathLine[] = [];

  const cite = (ref: string): string => {
    if (!citedRefs.includes(ref)) citedRefs.push(ref);
    return ref;
  };
  const resolveCitations = (): Clause[] =>
    citedRefs
      .map((ref) => policy.clauses.find((c) => c.ref === ref))
      .filter((c): c is Clause => c != null);

  const finish = (partial: Omit<Decision, "line" | "grossAmount" | "trace" | "citations" | "math">): Decision => ({
    line,
    grossAmount: gross,
    trace,
    citations: resolveCitations(),
    math,
    ...partial,
  });

  math.push({
    label: qty > 1 ? `Charge (${qty} × ${fmtAED(item.unitPrice)})` : "Charge",
    amount: gross,
  });

  // 0 — Provenance: how free text became this catalogue item.
  if (line.aiNote) {
    trace.push({
      rule: "Identification",
      outcome: "note",
      detail: `"${line.raw}" — ${line.aiNote} Mapping proposed by the AI assistant and confirmed by the prescriber; adjudicated as ${item.name}.`,
    });
  }

  // 1 — Eligibility: policy in force on the date of service.
  const asOfDate = asOf.slice(0, 10);
  const active = policy.periodStart <= asOfDate && asOfDate <= policy.periodEnd;
  trace.push({
    rule: "Eligibility",
    outcome: active ? "pass" : "fail",
    detail: `Policy in force ${policy.periodStart} to ${policy.periodEnd}; member enrolment ${active ? "active" : "not active"} on ${asOfDate}.`,
    clauseRef: cite(policy.eligibilityClauseRef),
  });
  if (!active) {
    return finish({
      verdict: "NOT_COVERED",
      headline: "Policy not in force on the date of service.",
      insurerPays: 0,
      patientPays: gross,
      nextStep: "Confirm the member's current policy before proceeding.",
    });
  }

  // 2 — Benefit category.
  const benefit = policy.categories[item.category];
  const catLabel = CATEGORY_LABELS[item.category];
  if (!benefit || !benefit.covered) {
    const ref = benefit?.notCoveredClauseRef ?? benefit?.clauseRef;
    trace.push({
      rule: "Benefit category",
      outcome: "fail",
      detail: `${catLabel} is not a benefit under ${policy.planName}.`,
      clauseRef: ref ? cite(ref) : undefined,
    });
    return finish({
      verdict: "NOT_COVERED",
      headline: `${catLabel} is not a benefit under this plan.`,
      insurerPays: 0,
      patientPays: gross,
      nextStep: "Payable by the patient in full, or check the member's top-up cover.",
    });
  }
  trace.push({
    rule: "Benefit category",
    outcome: "pass",
    detail: `${catLabel} is a covered benefit under ${policy.planName}.`,
    clauseRef: cite(benefit.clauseRef),
  });

  // 3 — Exclusion screen, with chronic-register waivers.
  for (const rule of policy.exclusions) {
    if (!item.tags?.includes(rule.tag)) continue;
    const waiver = rule.waivedByChronicIcdPrefixes
      ?.map((prefix) => patient.conditions.find((c) => c.icd.startsWith(prefix)))
      .find((c) => c != null);
    if (waiver && rule.waiverClauseRef) {
      trace.push({
        rule: "Exclusion screen",
        outcome: "flag",
        detail: `Exclusion ${rule.clauseRef} considered — waived under clause ${cite(rule.waiverClauseRef)}: registered chronic condition ${waiver.label} (ICD-10 ${waiver.icd}).`,
        clauseRef: cite(rule.clauseRef),
      });
      continue;
    }
    const clause = policy.clauses.find((c) => c.ref === rule.clauseRef);
    trace.push({
      rule: "Exclusion screen",
      outcome: "fail",
      detail: `Item falls under ${clause?.title ?? "a policy exclusion"} (clause ${rule.clauseRef}).${
        rule.waivedByChronicIcdPrefixes
          ? " No registered chronic condition on the member's file waives this exclusion."
          : ""
      }`,
      clauseRef: cite(rule.clauseRef),
    });
    const nextStep =
      rule.tag === "supplement"
        ? "Payable by the patient. If treating a laboratory-confirmed deficiency, attach the result and resubmit for review."
        : "Payable by the patient in full.";
    return finish({
      verdict: "EXCLUDED",
      headline: `Excluded under clause ${rule.clauseRef} — ${clause?.title.replace("Exclusion — ", "") ?? "policy exclusion"}.`,
      insurerPays: 0,
      patientPays: gross,
      nextStep,
    });
  }
  if (!trace.some((t) => t.rule === "Exclusion screen")) {
    trace.push({
      rule: "Exclusion screen",
      outcome: "pass",
      detail: "No policy exclusion applies to this item.",
    });
  }

  // 4 — Formulary: generic substitution.
  if (
    policy.genericSubstitution &&
    item.tags?.includes("brand") &&
    item.genericAlternativeId
  ) {
    const alt = CATALOG_BY_ID[item.genericAlternativeId];
    if (alt) {
      const ref = policy.genericSubstitutionClauseRef ?? benefit.clauseRef;
      trace.push({
        rule: "Formulary — generic substitution",
        outcome: "fail",
        detail: `A UAE-registered bioequivalent generic is available: ${alt.name} at ${fmtAED(alt.unitPrice)}. The insurer's liability is limited to the generic cost.`,
        clauseRef: cite(ref),
      });
      return finish({
        verdict: "GENERIC_SUBSTITUTION",
        headline: `Not payable as prescribed — generic substitution applies (clause ${ref}).`,
        insurerPays: 0,
        patientPays: gross,
        alternative: {
          item: alt,
          note: `${alt.name} (${fmtAED(alt.unitPrice)}) is covered under the same benefit. Swap to restore cover, or document the medical justification for the brand.`,
        },
        nextStep: `Swap to ${alt.name} to restore cover.`,
      });
    }
  }

  // 5 — Session limits, consumed in prescription order.
  let coveredQty = qty;
  if (benefit.sessionLimitPerYear != null) {
    const limitRef = benefit.sessionLimitClauseRef ?? benefit.clauseRef;
    const remaining = limits.sessionsRemaining[item.category] ?? 0;
    const used = benefit.sessionLimitPerYear - remaining;
    if (remaining <= 0) {
      trace.push({
        rule: "Session limit",
        outcome: "fail",
        detail: `${benefit.sessionLimitPerYear} sessions per policy year; ${used} already used; 0 remaining before this prescription.`,
        clauseRef: cite(limitRef),
      });
      math.push({ label: "Sessions allowed per year", note: String(benefit.sessionLimitPerYear) });
      math.push({ label: "Sessions already used", note: String(used) });
      math.push({ label: "Sessions requested", note: String(qty) });
      return finish({
        verdict: "LIMIT_EXHAUSTED",
        headline: `Annual session limit exhausted (${used}/${benefit.sessionLimitPerYear} used) — clause ${limitRef}.`,
        insurerPays: 0,
        patientPays: gross,
        nextStep: "Sessions beyond the annual limit are payable by the patient, or defer to the next policy year.",
      });
    }
    coveredQty = Math.min(qty, remaining);
    trace.push({
      rule: "Session limit",
      outcome: coveredQty < qty ? "flag" : "pass",
      detail:
        coveredQty < qty
          ? `${remaining} of ${benefit.sessionLimitPerYear} sessions remain; ${coveredQty} of the ${qty} requested are payable, the rest by the member.`
          : `${remaining} of ${benefit.sessionLimitPerYear} sessions remain; ${qty} requested — within the limit.`,
      clauseRef: cite(limitRef),
    });
    limits.sessionsRemaining[item.category] = remaining - coveredQty;
  }

  // 6 — Prior authorization.
  const needsAuth =
    benefit.preAuthAlways === true ||
    (benefit.preAuthTags != null &&
      (item.tags?.some((t) => benefit.preAuthTags!.includes(t)) ?? false));
  if (needsAuth) {
    trace.push({
      rule: "Prior authorization",
      outcome: "flag",
      detail: `Prior authorization from ${policy.tpa} is required before this service. The figures below are the cover that applies once authorization is granted.`,
      clauseRef: cite(benefit.clauseRef),
    });
    if (policy.preAuthProcessClauseRef) cite(policy.preAuthProcessClauseRef);
  }

  // 7 — Co-payment. The per-encounter cap is shared by every line in the same
  // category on this prescription, so charges already made count against it.
  const coveredGross = round2(item.unitPrice * coveredQty);
  const memberExtra = round2(gross - coveredGross); // sessions beyond the limit
  const rawCopay = round2(coveredGross * (benefit.copayPct / 100));
  const capLeft =
    benefit.copayCapPerEncounter != null
      ? round2(benefit.copayCapPerEncounter - (limits.copayUsed[item.category] ?? 0))
      : undefined;
  const capApplied = capLeft != null && rawCopay > capLeft;
  const copay = capApplied ? Math.max(0, capLeft!) : rawCopay;
  let insurerShare = round2(coveredGross - copay);
  let patientShare = round2(copay + memberExtra);

  if (benefit.copayPct > 0) {
    trace.push({
      rule: "Co-payment",
      outcome: "pass",
      detail: `${benefit.copayPct}% co-payment applies${
        capApplied
          ? `, limited to the ${fmtAED(capLeft!)} left under the ${fmtAED(benefit.copayCapPerEncounter!)} per-encounter cap`
          : ""
      }: member ${fmtAED(copay)}, insurer ${fmtAED(insurerShare)}.`,
      clauseRef: cite(benefit.clauseRef),
    });
    math.push({
      label: `Co-payment (${benefit.copayPct}%${capApplied ? `, capped at ${fmtAED(benefit.copayCapPerEncounter!)}` : ""})`,
      amount: copay,
    });
  } else {
    trace.push({
      rule: "Co-payment",
      outcome: "pass",
      detail: "No co-payment — covered in full within the network.",
      clauseRef: cite(benefit.clauseRef),
    });
  }
  if (memberExtra > 0) {
    math.push({ label: "Sessions beyond annual limit", amount: memberExtra });
  }

  // 8 — Category sub-limit (AED), consumed in prescription order.
  let partialBySubLimit = false;
  if (benefit.annualSubLimit != null) {
    const subRef = benefit.subLimitClauseRef ?? benefit.clauseRef;
    const remaining = limits.subRemaining[item.category] ?? 0;
    trace.push({
      rule: "Sub-limit",
      outcome: "note",
      detail: `${catLabel} sub-limit ${fmtAED(benefit.annualSubLimit)} per policy year; ${fmtAED(remaining)} remaining before this item.`,
      clauseRef: cite(subRef),
    });
    if (remaining <= 0) {
      trace.push({
        rule: "Sub-limit",
        outcome: "fail",
        detail: `The ${catLabel.toLowerCase()} sub-limit is exhausted — further costs this policy year are payable by the member in full.`,
        clauseRef: cite(subRef),
      });
      return finish({
        verdict: "LIMIT_EXHAUSTED",
        headline: `${catLabel} sub-limit of ${fmtAED(benefit.annualSubLimit)} exhausted — clause ${subRef}.`,
        insurerPays: 0,
        patientPays: gross,
        nextStep: "Payable by the patient, or defer non-urgent items to the next policy year.",
      });
    }
    if (insurerShare > remaining) {
      trace.push({
        rule: "Sub-limit",
        outcome: "fail",
        detail: `Insurer share ${fmtAED(insurerShare)} exceeds the ${fmtAED(remaining)} remaining — the insurer's liability is limited to the remaining balance.`,
        clauseRef: cite(subRef),
      });
      math.push({ label: "Insurer share before sub-limit", amount: insurerShare });
      math.push({ label: "Sub-limit balance available", amount: remaining });
      insurerShare = remaining;
      patientShare = round2(gross - insurerShare);
      partialBySubLimit = true;
    }
    if (!needsAuth) {
      limits.subRemaining[item.category] = round2(
        Math.max(0, remaining - insurerShare),
      );
    }
  }

  // 9 — Annual aggregate limit.
  if (limits.annualRemaining <= 0) {
    trace.push({
      rule: "Annual limit",
      outcome: "fail",
      detail: `The annual aggregate limit of ${fmtAED(policy.annualLimit)} is used up for this policy year.`,
      clauseRef: cite(policy.annualLimitClauseRef),
    });
    return finish({
      verdict: "LIMIT_EXHAUSTED",
      headline: `Annual limit of ${fmtAED(policy.annualLimit)} exhausted — clause ${policy.annualLimitClauseRef}.`,
      insurerPays: 0,
      patientPays: gross,
      nextStep: "Payable by the patient, or defer non-urgent items to the next policy year.",
    });
  }
  if (insurerShare > limits.annualRemaining) {
    trace.push({
      rule: "Annual limit",
      outcome: "fail",
      detail: `Insurer share exceeds the ${fmtAED(limits.annualRemaining)} remaining under the annual aggregate limit.`,
      clauseRef: cite(policy.annualLimitClauseRef),
    });
    insurerShare = round2(limits.annualRemaining);
    patientShare = round2(gross - insurerShare);
    partialBySubLimit = true;
  } else {
    trace.push({
      rule: "Annual limit",
      outcome: "note",
      detail: `Within the annual aggregate limit of ${fmtAED(policy.annualLimit)} — ${fmtAED(limits.annualRemaining)} remaining.`,
      clauseRef: cite(policy.annualLimitClauseRef),
    });
  }
  if (!needsAuth) {
    limits.annualRemaining = round2(Math.max(0, limits.annualRemaining - insurerShare));
  }
  if (benefit.copayCapPerEncounter != null) {
    limits.copayUsed[item.category] = round2((limits.copayUsed[item.category] ?? 0) + copay);
  }

  math.push({ label: "Insurer pays", amount: insurerShare });
  math.push({ label: "Patient pays", amount: patientShare });

  // Verdict.
  if (needsAuth) {
    return finish({
      verdict: "PRIOR_AUTH_REQUIRED",
      headline: `Prior authorization required — estimated cover ${fmtAED(insurerShare)} once approved.`,
      insurerPays: insurerShare,
      patientPays: patientShare,
      pendingApproval: true,
      nextStep: `Generate the prior authorization request to ${policy.tpa}.`,
    });
  }
  if (partialBySubLimit || coveredQty < qty) {
    return finish({
      verdict: "PARTIALLY_COVERED",
      headline: `Partially covered — insurer pays ${fmtAED(insurerShare)}, patient pays ${fmtAED(patientShare)}.`,
      insurerPays: insurerShare,
      patientPays: patientShare,
      nextStep: "Collect the patient share at the point of service.",
    });
  }
  if (patientShare > 0) {
    return finish({
      verdict: "APPROVED_WITH_COPAY",
      headline: `Approved with ${benefit.copayPct}% co-payment — collect ${fmtAED(patientShare)} from the patient.`,
      insurerPays: insurerShare,
      patientPays: patientShare,
    });
  }
  return finish({
    verdict: "APPROVED",
    headline: "Approved — covered in full, no patient payment.",
    insurerPays: insurerShare,
    patientPays: 0,
  });
}
