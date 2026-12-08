import { describe, expect, it } from "vitest";
import { CATALOG } from "@/data/catalog";
import { PATIENTS_BY_ID } from "@/data/patients";
import { POLICIES_BY_ID } from "@/data/policies";
import { adjudicate } from "@/engine/adjudicate";
import { parseRx } from "@/engine/parse";
import type { Patient } from "@/engine/types";

const AS_OF = "2026-08-26";

function run(patient: Patient, text?: string) {
  const policy = POLICIES_BY_ID[patient.policyId];
  const { lines, unmatched } = parseRx(text ?? patient.sampleRx, CATALOG);
  return adjudicate(lines, unmatched, patient, policy, AS_OF);
}

describe("Ahmed — Emerald Comprehensive sample prescription", () => {
  const result = run(PATIENTS_BY_ID["ahmed"]);
  const byId = Object.fromEntries(result.decisions.map((d) => [d.line.item.id, d]));

  it("parses all seven lines with nothing unmatched", () => {
    expect(result.decisions).toHaveLength(7);
    expect(result.unmatched).toHaveLength(0);
  });

  it("approves metformin with the 10% pharmacy copay", () => {
    const d = byId["metformin-500"];
    expect(d.verdict).toBe("APPROVED_WITH_COPAY");
    expect(d.insurerPays).toBe(16.2);
    expect(d.patientPays).toBe(1.8);
  });

  it("requires generic substitution for Lipitor and offers atorvastatin", () => {
    const d = byId["lipitor-20"];
    expect(d.verdict).toBe("GENERIC_SUBSTITUTION");
    expect(d.alternative?.item.id).toBe("atorvastatin-20");
    expect(d.citations.some((c) => c.ref === "4.3.2")).toBe(true);
  });

  it("waives the GLP-1 exclusion for a registered diabetic", () => {
    const d = byId["ozempic-1"];
    expect(d.verdict).toBe("APPROVED_WITH_COPAY");
    const waiver = d.trace.find((t) => t.rule === "Exclusion screen");
    expect(waiver?.outcome).toBe("flag");
    expect(waiver?.detail).toContain("E11.9");
  });

  it("approves HbA1c in full under diagnostics", () => {
    expect(byId["hba1c"].verdict).toBe("APPROVED");
    expect(byId["hba1c"].insurerPays).toBe(95);
  });

  it("flags the MRI for prior authorization with a full-cover estimate", () => {
    const d = byId["mri-lumbar"];
    expect(d.verdict).toBe("PRIOR_AUTH_REQUIRED");
    expect(d.pendingApproval).toBe(true);
    expect(d.insurerPays).toBe(1850);
  });

  it("rejects physiotherapy — 12 of 12 sessions used, clause 4.8.1", () => {
    const d = byId["physio-msk"];
    expect(d.verdict).toBe("LIMIT_EXHAUSTED");
    expect(d.line.qty).toBe(6);
    expect(d.patientPays).toBe(1440);
    expect(d.citations.some((c) => c.ref === "4.8.1")).toBe(true);
  });

  it("excludes the multivitamin under clause 7.4", () => {
    const d = byId["multivit-syrup"];
    expect(d.verdict).toBe("EXCLUDED");
    expect(d.citations.some((c) => c.ref === "7.4")).toBe(true);
  });
});

describe("Fatima — EBP pharmacy sub-limit consumed in prescription order", () => {
  const result = run(PATIENTS_BY_ID["fatima"]);
  const byId = Object.fromEntries(result.decisions.map((d) => [d.line.item.id, d]));

  it("pays Clexane only up to the AED 120 sub-limit balance", () => {
    const d = byId["clexane-40"];
    expect(d.verdict).toBe("PARTIALLY_COVERED");
    expect(d.insurerPays).toBe(120);
    expect(d.patientPays).toBe(100);
    expect(d.citations.some((c) => c.ref === "5.3.1")).toBe(true);
  });

  it("rejects folic acid because Clexane consumed the balance in this prescription", () => {
    const d = byId["folic-5"];
    expect(d.verdict).toBe("LIMIT_EXHAUSTED");
    expect(d.patientPays).toBe(22);
  });

  it("covers the growth scan under maternity with 10% copay", () => {
    const d = byId["us-ob"];
    expect(d.verdict).toBe("APPROVED_WITH_COPAY");
    expect(d.patientPays).toBe(35);
  });

  it("caps the consultation copay at AED 50", () => {
    const d = byId["gp-consult"];
    expect(d.patientPays).toBe(50);
    expect(d.insurerPays).toBe(200);
  });
});

describe("Rajesh — EBP without a chronic register entry", () => {
  const result = run(PATIENTS_BY_ID["rajesh"]);
  const byId = Object.fromEntries(result.decisions.map((d) => [d.line.item.id, d]));

  it("excludes Wegovy for weight management under clause 8.9", () => {
    const d = byId["wegovy-24"];
    expect(d.verdict).toBe("EXCLUDED");
    expect(d.citations.some((c) => c.ref === "8.9")).toBe(true);
  });

  it("requires prior auth for CT brain with a capped-copay estimate", () => {
    const d = byId["ct-brain"];
    expect(d.verdict).toBe("PRIOR_AUTH_REQUIRED");
    expect(d.patientPays).toBe(240);
    expect(d.insurerPays).toBe(960);
  });

  it("covers the CBC with a 20% copay", () => {
    const d = byId["cbc"];
    expect(d.verdict).toBe("APPROVED_WITH_COPAY");
    expect(d.patientPays).toBe(12);
  });
});

describe("Mariam — dental sub-limit on the comprehensive plan", () => {
  const result = run(PATIENTS_BY_ID["mariam"]);
  const byId = Object.fromEntries(result.decisions.map((d) => [d.line.item.id, d]));

  it("covers dental scaling with 20% copay inside the sub-limit", () => {
    const d = byId["dental-scaling"];
    expect(d.verdict).toBe("APPROVED_WITH_COPAY");
    expect(d.patientPays).toBe(60);
  });

  it("covers the flu vaccine in full as preventive care", () => {
    expect(byId["flu-vaccine"].verdict).toBe("APPROVED");
  });
});

describe("AI-identified lines", () => {
  it("records the identification provenance as the first trace step", () => {
    const patient = PATIENTS_BY_ID["mariam"];
    const policy = POLICIES_BY_ID[patient.policyId];
    const line = {
      raw: "Dolo 650",
      item: CATALOG.find((i) => i.id === "paracetamol-500")!,
      qty: 1,
      aiNote: "Dolo 650 is an Indian brand of paracetamol 650mg.",
    };
    const result = adjudicate([line], [], patient, policy, AS_OF);
    const d = result.decisions[0];
    expect(d.trace[0].rule).toBe("Identification");
    expect(d.trace[0].detail).toContain("confirmed by the prescriber");
    expect(d.verdict).toBe("APPROVED_WITH_COPAY");
  });
});

describe("Per-encounter co-payment cap", () => {
  it("shares the imaging cap across lines on one prescription", () => {
    const patient = PATIENTS_BY_ID["rajesh"];
    const policy = POLICIES_BY_ID[patient.policyId];
    const xray = CATALOG.find(
      (i) => i.category === "imaging" && !i.tags?.includes("advanced-imaging"),
    )!;
    const line = { raw: xray.name, item: { ...xray, unitPrice: 1800 }, qty: 1 };
    const [first, second] = adjudicate([line, line], [], patient, policy, AS_OF).decisions;
    expect(first.patientPays).toBe(360); // 20% of 1,800
    expect(second.patientPays).toBe(140); // only 140 of the AED 500 cap is left
  });
});

describe("Annual aggregate limit", () => {
  it("returns LIMIT_EXHAUSTED, not a zero partial cover, once the limit is used up", () => {
    const base = PATIENTS_BY_ID["rajesh"];
    const patient = { ...base, utilization: { ...base.utilization, annualUsed: 150_000 } };
    const cbc = run(patient).decisions.find((d) => d.line.item.id === "cbc")!;
    expect(cbc.verdict).toBe("LIMIT_EXHAUSTED");
    expect(cbc.insurerPays).toBe(0);
  });
});

describe("Determinism", () => {
  it("returns identical decisions for identical input", () => {
    const a = run(PATIENTS_BY_ID["ahmed"]);
    const b = run(PATIENTS_BY_ID["ahmed"]);
    expect(JSON.stringify(a.decisions)).toBe(JSON.stringify(b.decisions));
  });
});
