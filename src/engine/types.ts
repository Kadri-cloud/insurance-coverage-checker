export type CategoryId =
  | "consultation"
  | "pharmacy"
  | "diagnostics"
  | "imaging"
  | "physiotherapy"
  | "maternity"
  | "preventive"
  | "dental";

export type CatalogItem = {
  id: string;
  name: string;
  /** Shown under the name, e.g. the generic molecule for a brand. */
  subtitle?: string;
  kind: "drug" | "lab" | "imaging" | "procedure" | "vaccine";
  category: CategoryId;
  code: { system: "ATC" | "CPT" | "CDT"; value: string };
  unitPrice: number;
  unitLabel?: string;
  tags?: string[];
  genericAlternativeId?: string;
  synonyms?: string[];
};

export type CategoryBenefit = {
  covered: boolean;
  copayPct: number;
  /** Caps the patient's copay per encounter, in AED. */
  copayCapPerEncounter?: number;
  annualSubLimit?: number;
  /** Cites the precise sub-clause for the sub-limit; falls back to clauseRef. */
  subLimitClauseRef?: string;
  sessionLimitPerYear?: number;
  sessionLimitClauseRef?: string;
  /** Item tags that trigger prior authorization in this category. */
  preAuthTags?: string[];
  preAuthAlways?: boolean;
  clauseRef: string;
  notCoveredClauseRef?: string;
};

export type Clause = { ref: string; title: string; text: string };

export type ExclusionRule = {
  tag: string;
  clauseRef: string;
  /** ICD-10 prefixes on the member's chronic register that waive this exclusion. */
  waivedByChronicIcdPrefixes?: string[];
  waiverClauseRef?: string;
};

export type Policy = {
  id: string;
  insurer: string;
  planName: string;
  tpa: string;
  network: string;
  regulator: string;
  annualLimit: number;
  periodStart: string;
  periodEnd: string;
  categories: Partial<Record<CategoryId, CategoryBenefit>>;
  exclusions: ExclusionRule[];
  genericSubstitution: boolean;
  genericSubstitutionClauseRef?: string;
  annualLimitClauseRef: string;
  eligibilityClauseRef: string;
  preAuthProcessClauseRef?: string;
  clauses: Clause[];
  cardTheme: "emerald" | "indigo";
};

export type ChronicCondition = { icd: string; label: string };

export type Patient = {
  id: string;
  name: string;
  age: number;
  sex: "M" | "F";
  memberId: string;
  emiratesId: string;
  policyId: string;
  conditions: ChronicCondition[];
  utilization: {
    annualUsed: number;
    categoryUsed: Partial<Record<CategoryId, number>>;
    sessionsUsed: Partial<Record<CategoryId, number>>;
  };
  sampleRx: string;
};

export type RxLine = {
  raw: string;
  item: CatalogItem;
  qty: number;
  /** Present when the item was identified by the AI assistant and the mapping confirmed by the prescriber. */
  aiNote?: string;
};

export type VerdictCode =
  | "APPROVED"
  | "APPROVED_WITH_COPAY"
  | "PARTIALLY_COVERED"
  | "PRIOR_AUTH_REQUIRED"
  | "GENERIC_SUBSTITUTION"
  | "LIMIT_EXHAUSTED"
  | "EXCLUDED"
  | "NOT_COVERED";

export type TraceOutcome = "pass" | "flag" | "fail" | "note";

export type TraceStep = {
  rule: string;
  outcome: TraceOutcome;
  detail: string;
  clauseRef?: string;
};

export type MathLine = { label: string; amount?: number; note?: string };

export type Decision = {
  line: RxLine;
  verdict: VerdictCode;
  headline: string;
  grossAmount: number;
  insurerPays: number;
  patientPays: number;
  /** True when amounts are the estimate that applies once prior auth is granted. */
  pendingApproval?: boolean;
  trace: TraceStep[];
  citations: Clause[];
  math: MathLine[];
  alternative?: { item: CatalogItem; note: string };
  nextStep?: string;
};

export type Adjudication = {
  patient: Patient;
  policy: Policy;
  asOf: string;
  decisions: Decision[];
  unmatched: string[];
  totals: {
    gross: number;
    insurer: number;
    patient: number;
    pendingCount: number;
    actionCount: number;
  };
};
