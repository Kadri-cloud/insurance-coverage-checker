import { describe, expect, it } from "vitest";
import { CATALOG } from "@/data/catalog";
import { parseRx } from "@/engine/parse";

function ids(text: string) {
  return parseRx(text, CATALOG).lines.map((l) => l.item.id);
}

describe("free-text prescription parsing", () => {
  it("strips dosage and frequency noise", () => {
    expect(ids("Metformin 500mg 1-0-1 x 30 days")).toEqual(["metformin-500"]);
    expect(ids("Lipitor 20mg 0-0-1")).toEqual(["lipitor-20"]);
    expect(ids("Ozempic 1mg weekly")).toEqual(["ozempic-1"]);
  });

  it("matches lab and imaging synonyms", () => {
    expect(ids("HbA1c")).toEqual(["hba1c"]);
    expect(ids("full blood count")).toEqual(["cbc"]);
    expect(ids("MRI lumbar spine")).toEqual(["mri-lumbar"]);
  });

  it("extracts session quantities for session-based items only", () => {
    const physio = parseRx("Physiotherapy x 6 sessions", CATALOG).lines[0];
    expect(physio.item.id).toBe("physio-msk");
    expect(physio.qty).toBe(6);

    const clexane = parseRx("Clexane 40mg x 10 syringes", CATALOG).lines[0];
    expect(clexane.item.id).toBe("clexane-40");
    expect(clexane.qty).toBe(1);
  });

  it("tolerates small typos", () => {
    expect(ids("Atorvastatn 20mg")).toEqual(["atorvastatin-20"]);
  });

  it("matches UAE paracetamol brands from the dictionary", () => {
    expect(ids("Panadol 500mg 1-1-1")).toEqual(["paracetamol-500"]);
    expect(ids("Adol")).toEqual(["paracetamol-500"]);
  });

  it("reports lines it cannot match instead of guessing", () => {
    const { lines, unmatched } = parseRx("Dolo 650", CATALOG);
    expect(lines).toHaveLength(0);
    expect(unmatched).toEqual(["Dolo 650"]);
  });

  it("ignores list numbering and bullets", () => {
    expect(ids("1. Metformin 500mg\n- HbA1c")).toEqual(["metformin-500", "hba1c"]);
  });
});
