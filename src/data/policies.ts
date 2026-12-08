import type { Policy } from "@/engine/types";

/**
 * Two fictional insurers with policy wording modelled on real UAE market
 * documents: a comprehensive plan and a DHA Essential Benefits Plan (EBP).
 * Every rule the engine applies cites a clause from these schedules.
 */
export const POLICIES: Policy[] = [
  {
    id: "gu-emerald",
    insurer: "Gulf Union Care",
    planName: "Emerald Comprehensive",
    tpa: "GulfMed TPA",
    network: "GN+ Comprehensive Network",
    regulator: "Dubai Health Authority (DHA)",
    annualLimit: 1_000_000,
    periodStart: "2026-01-01",
    periodEnd: "2026-12-31",
    cardTheme: "emerald",
    genericSubstitution: true,
    genericSubstitutionClauseRef: "4.3.2",
    annualLimitClauseRef: "6.1",
    eligibilityClauseRef: "2.1",
    preAuthProcessClauseRef: "8.1",
    categories: {
      consultation: { covered: true, copayPct: 0, clauseRef: "4.1" },
      pharmacy: { covered: true, copayPct: 10, clauseRef: "4.3" },
      diagnostics: { covered: true, copayPct: 0, clauseRef: "4.5" },
      imaging: {
        covered: true,
        copayPct: 0,
        preAuthTags: ["advanced-imaging"],
        clauseRef: "4.6",
      },
      physiotherapy: {
        covered: true,
        copayPct: 10,
        sessionLimitPerYear: 12,
        sessionLimitClauseRef: "4.8.1",
        clauseRef: "4.8",
      },
      maternity: { covered: true, copayPct: 0, clauseRef: "4.10" },
      preventive: { covered: true, copayPct: 0, clauseRef: "4.11" },
      dental: {
        covered: true,
        copayPct: 20,
        annualSubLimit: 3_500,
        clauseRef: "4.9",
      },
    },
    exclusions: [
      { tag: "supplement", clauseRef: "7.4" },
      { tag: "weight-management", clauseRef: "7.9" },
      {
        tag: "glp1",
        clauseRef: "7.9",
        waivedByChronicIcdPrefixes: ["E11"],
        waiverClauseRef: "5.2",
      },
      { tag: "cosmetic", clauseRef: "7.2" },
    ],
    clauses: [
      {
        ref: "2.1",
        title: "Period of cover and eligibility",
        text: "Benefits are payable only for Eligible Treatment received during the Period of Cover stated in the Certificate of Insurance, while the Member's enrolment remains in force and premiums are paid up to date.",
      },
      {
        ref: "3.4",
        title: "Direct billing",
        text: "Within the GN+ Comprehensive Network, the Insurer settles Eligible Expenses directly with the Provider. The Member is responsible only for the co-payments stated in the Table of Benefits at the point of service.",
      },
      {
        ref: "4.1",
        title: "Outpatient consultations",
        text: "Consultations with general practitioners and specialists within the Network are covered in full, with no co-payment, when medically necessary and supported by the treating physician's notes.",
      },
      {
        ref: "4.3",
        title: "Prescribed medicines",
        text: "Medicines prescribed by the treating physician and dispensed against a valid prescription are covered subject to a 10% co-payment per pharmacy encounter, provided the medicine is registered with the UAE Ministry of Health and Prevention and listed on the Insurer's formulary.",
      },
      {
        ref: "4.3.2",
        title: "Generic substitution",
        text: "Where a bioequivalent generic medicine registered in the UAE is available, the Insurer's liability is limited to the cost of the generic equivalent. If the Member or physician elects the originator brand without a documented medical justification, the price difference — or, where the brand is dispensed without substitution, the full cost — is borne by the Member.",
      },
      {
        ref: "4.5",
        title: "Diagnostic and laboratory services",
        text: "Laboratory investigations and routine diagnostic procedures ordered by the treating physician are covered in full when performed within the Network.",
      },
      {
        ref: "4.6",
        title: "Advanced imaging",
        text: "Magnetic resonance imaging (MRI), computed tomography (CT) and positron emission tomography (PET) require the Insurer's prior authorization. Requests must state the clinical indication and are answered within the service standard in clause 8.1.",
      },
      {
        ref: "4.8",
        title: "Physiotherapy",
        text: "Physiotherapy prescribed by the treating physician is covered subject to a 10% co-payment, up to a maximum of twelve (12) sessions per Member per Policy Year as set out in clause 4.8.1.",
      },
      {
        ref: "4.8.1",
        title: "Physiotherapy session limit",
        text: "The Insurer's liability for physiotherapy is limited to twelve (12) sessions per Member per Policy Year. Sessions beyond this limit are not Eligible Expenses and are payable by the Member in full.",
      },
      {
        ref: "4.9",
        title: "Dental treatment",
        text: "Routine dental treatment is covered subject to a 20% co-payment and an annual sub-limit of AED 3,500 per Member per Policy Year. Orthodontic and purely cosmetic dental work is excluded under clause 7.2.",
      },
      {
        ref: "4.10",
        title: "Maternity",
        text: "Maternity benefits, including antenatal care and ultrasound scans ordered by the treating obstetrician, are covered in full within the Network.",
      },
      {
        ref: "4.11",
        title: "Preventive services",
        text: "Vaccinations on the DHA preventive schedule and periodic health screenings are covered in full with no co-payment.",
      },
      {
        ref: "5.2",
        title: "Chronic disease management",
        text: "Medicines and consumables prescribed for a chronic condition recorded on the Member's chronic disease register — including diabetes mellitus, hypertension and asthma — are Eligible Expenses, notwithstanding any exclusion that would otherwise apply to the same medicine when used for a non-registered indication.",
      },
      {
        ref: "6.1",
        title: "Annual aggregate limit",
        text: "The Insurer's total liability for each Member shall not exceed AED 1,000,000 per Policy Year across all benefits.",
      },
      {
        ref: "7.2",
        title: "Exclusion — cosmetic treatment",
        text: "Treatment, surgery or medicines undertaken for cosmetic or aesthetic purposes are excluded, except reconstructive surgery following an accident or cancer treatment covered under this Policy.",
      },
      {
        ref: "7.4",
        title: "Exclusion — vitamins and dietary supplements",
        text: "Vitamins, minerals, tonics and dietary supplements are excluded unless prescribed for the treatment of a clinically confirmed deficiency evidenced by a laboratory result on file with the Insurer.",
      },
      {
        ref: "7.9",
        title: "Exclusion — weight management",
        text: "Medicines, procedures and programmes whose primary purpose is weight reduction or appetite control are excluded, including GLP-1 receptor agonists prescribed for weight management. This exclusion does not apply where clause 5.2 (chronic disease management) applies.",
      },
      {
        ref: "8.1",
        title: "Prior authorization service standard",
        text: "Prior authorization requests submitted through the TPA portal with complete clinical information are determined within sixty (60) minutes for outpatient services during working hours. The authorization reference must be quoted on the Provider's claim.",
      },
    ],
  },
  {
    id: "ft-ebp",
    insurer: "Falcon Takaful",
    planName: "Essential Benefits Plan",
    tpa: "Amanah TPA",
    network: "RN-2 Restricted Network",
    regulator: "Dubai Health Authority (DHA)",
    annualLimit: 150_000,
    periodStart: "2026-01-01",
    periodEnd: "2026-12-31",
    cardTheme: "indigo",
    genericSubstitution: true,
    genericSubstitutionClauseRef: "5.3.2",
    annualLimitClauseRef: "7.1",
    eligibilityClauseRef: "2.1",
    preAuthProcessClauseRef: "9.1",
    categories: {
      consultation: {
        covered: true,
        copayPct: 20,
        copayCapPerEncounter: 50,
        clauseRef: "5.1",
      },
      pharmacy: {
        covered: true,
        copayPct: 30,
        annualSubLimit: 1_500,
        subLimitClauseRef: "5.3.1",
        clauseRef: "5.3",
      },
      diagnostics: {
        covered: true,
        copayPct: 20,
        copayCapPerEncounter: 500,
        clauseRef: "5.4",
      },
      imaging: {
        covered: true,
        copayPct: 20,
        copayCapPerEncounter: 500,
        preAuthTags: ["advanced-imaging"],
        clauseRef: "5.5",
      },
      physiotherapy: {
        covered: true,
        copayPct: 20,
        sessionLimitPerYear: 6,
        preAuthAlways: true,
        clauseRef: "5.6",
      },
      maternity: { covered: true, copayPct: 10, clauseRef: "5.7" },
      preventive: { covered: true, copayPct: 0, clauseRef: "5.8" },
      dental: {
        covered: false,
        copayPct: 0,
        clauseRef: "5.9",
        notCoveredClauseRef: "8.11",
      },
    },
    exclusions: [
      { tag: "supplement", clauseRef: "8.4" },
      { tag: "weight-management", clauseRef: "8.9" },
      {
        tag: "glp1",
        clauseRef: "8.9",
        waivedByChronicIcdPrefixes: ["E11"],
        waiverClauseRef: "6.2",
      },
      { tag: "cosmetic", clauseRef: "8.2" },
    ],
    clauses: [
      {
        ref: "2.1",
        title: "Period of cover and eligibility",
        text: "This plan is issued in accordance with Dubai Health Insurance Law No. (11) of 2013 and the DHA Essential Benefits Plan framework. Benefits are payable only for treatment received during the Period of Cover while the Member's enrolment remains in force.",
      },
      {
        ref: "5.1",
        title: "Outpatient consultations",
        text: "Consultations within the RN-2 Restricted Network are covered subject to a 20% co-payment, capped at AED 50 per consultation.",
      },
      {
        ref: "5.3",
        title: "Prescribed medicines",
        text: "Medicines on the DHA formulary prescribed by the treating physician are covered subject to a 30% co-payment, within an annual pharmacy sub-limit of AED 1,500 per Member per Policy Year as set out in clause 5.3.1.",
      },
      {
        ref: "5.3.1",
        title: "Pharmacy sub-limit",
        text: "The Insurer's aggregate liability for outpatient medicines is limited to AED 1,500 per Member per Policy Year. Once this sub-limit is exhausted, further medicine costs in that Policy Year are payable by the Member in full. Where the remaining balance is less than the Insurer's share of a claim, the Insurer's liability is limited to that remaining balance.",
      },
      {
        ref: "5.3.2",
        title: "Generic substitution",
        text: "Where a bioequivalent generic medicine registered in the UAE is available, the Insurer's liability is limited to the cost of the generic equivalent.",
      },
      {
        ref: "5.4",
        title: "Diagnostic and laboratory services",
        text: "Laboratory investigations ordered by the treating physician are covered subject to a 20% co-payment, capped at AED 500 per encounter.",
      },
      {
        ref: "5.5",
        title: "Imaging",
        text: "Diagnostic imaging is covered subject to a 20% co-payment capped at AED 500 per encounter. Advanced imaging (MRI, CT, PET) requires prior authorization under clause 9.1.",
      },
      {
        ref: "5.6",
        title: "Physiotherapy",
        text: "Physiotherapy is covered subject to prior authorization for every course of treatment, a 20% co-payment, and a maximum of six (6) sessions per Member per Policy Year.",
      },
      {
        ref: "5.7",
        title: "Maternity",
        text: "Antenatal care, prescribed maternity medicines and ultrasound scans ordered by the treating obstetrician are covered subject to a 10% co-payment, in line with the DHA Essential Benefits Plan maternity schedule.",
      },
      {
        ref: "5.8",
        title: "Preventive services",
        text: "Vaccinations on the DHA preventive schedule are covered in full with no co-payment.",
      },
      {
        ref: "5.9",
        title: "Dental treatment",
        text: "Dental treatment is not a benefit under this plan, except emergency treatment for the relief of acute pain following an accident. See exclusion 8.11.",
      },
      {
        ref: "6.2",
        title: "Chronic disease management",
        text: "Medicines prescribed for a chronic condition recorded on the Member's chronic disease register are Eligible Expenses within the applicable benefit limits, notwithstanding any exclusion that would otherwise apply to the same medicine for a non-registered indication.",
      },
      {
        ref: "7.1",
        title: "Annual aggregate limit",
        text: "The Insurer's total liability for each Member shall not exceed AED 150,000 per Policy Year across all benefits.",
      },
      {
        ref: "8.2",
        title: "Exclusion — cosmetic treatment",
        text: "Treatment, surgery or medicines undertaken for cosmetic or aesthetic purposes are excluded.",
      },
      {
        ref: "8.4",
        title: "Exclusion — vitamins and dietary supplements",
        text: "Vitamins, minerals, tonics and dietary supplements are excluded unless prescribed for the treatment of a clinically confirmed deficiency evidenced by a laboratory result.",
      },
      {
        ref: "8.9",
        title: "Exclusion — weight management",
        text: "Medicines, procedures and programmes whose primary purpose is weight reduction or appetite control are excluded, including GLP-1 receptor agonists prescribed for weight management. This exclusion does not apply where clause 6.2 (chronic disease management) applies.",
      },
      {
        ref: "8.11",
        title: "Exclusion — dental",
        text: "Dental and gum treatments, dentures, crowns, bridges and orthodontics are excluded, except emergency treatment for the relief of acute dental pain following an accident.",
      },
      {
        ref: "9.1",
        title: "Prior authorization service standard",
        text: "Prior authorization requests submitted through the TPA portal with complete clinical information are determined within one (1) working day. The authorization reference must be quoted on the Provider's claim.",
      },
    ],
  },
];

export const POLICIES_BY_ID: Record<string, Policy> = Object.fromEntries(
  POLICIES.map((p) => [p.id, p]),
);

/**
 * Date of service for every demo check. Pinned, not read from the clock: the
 * sample policies end on 31 Dec 2026, and a live clock would reject every line
 * from 1 Jan 2027. Point this at a new date when the policy periods roll over.
 */
export const DEMO_AS_OF = "2026-12-08";
