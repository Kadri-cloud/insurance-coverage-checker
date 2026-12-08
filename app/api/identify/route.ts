import { NextResponse } from "next/server";
import { CATALOG } from "@/data/catalog";

/**
 * Identifies prescription lines the deterministic parser could not match —
 * typically foreign brand names. The model only proposes a catalogue mapping
 * with its reasoning; the prescriber confirms it in the UI, and coverage is
 * then adjudicated by the rules engine as usual. Without an OPENROUTER_API_KEY
 * the endpoint reports itself unavailable and the app behaves as before.
 */

const MODEL = process.env.OPENROUTER_MODEL ?? "anthropic/claude-haiku-4.5";

type RawProposal = { line?: unknown; itemId?: unknown; reason?: unknown };

const SYSTEM_PROMPT = `You are a hospital pharmacist's assistant in Dubai. Prescribers write medicines, lab tests and procedures free-hand, often using foreign brand names (Indian, Filipino, Egyptian, European). Your job is to identify what each written line actually is and map it to the hospital's formulary catalogue.

Rules:
- Map each line to the id of the single closest catalogue item, or null if nothing fits or you are not confident. Never guess between plausibly different products — prefer null.
- reason: one short sentence naming what the written product is (brand name → molecule and strength) and noting any difference from the catalogue item (e.g. a different strength).
- Reply with ONLY a JSON array, no prose: [{"line": string, "itemId": string | null, "reason": string}]`;

export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    return NextResponse.json({ available: false, proposals: [] });
  }

  let lines: string[];
  try {
    const body = (await req.json()) as { lines?: unknown };
    lines = Array.isArray(body.lines)
      ? body.lines.filter((l): l is string => typeof l === "string").slice(0, 20)
      : [];
  } catch {
    lines = [];
  }
  if (lines.length === 0) {
    return NextResponse.json({ available: true, proposals: [] });
  }

  const catalogue = CATALOG.map(
    (i) => `${i.id}: ${i.name}${i.subtitle ? ` (${i.subtitle})` : ""}`,
  ).join("\n");
  const userPrompt = `Catalogue:\n${catalogue}\n\nUnrecognized prescription lines:\n${lines
    .map((l) => `- ${l}`)
    .join("\n")}`;

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      return NextResponse.json({ available: false, proposals: [] });
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    const jsonText = text.match(/\[[\s\S]*\]/)?.[0] ?? "[]";
    let parsed: RawProposal[];
    try {
      const candidate = JSON.parse(jsonText);
      parsed = Array.isArray(candidate) ? candidate : [];
    } catch {
      parsed = [];
    }

    const validIds = new Set(CATALOG.map((i) => i.id));
    const proposals = lines.map((raw) => {
      const match = parsed.find(
        (p) => typeof p.line === "string" && p.line.trim() === raw.trim(),
      );
      const itemId =
        match && typeof match.itemId === "string" && validIds.has(match.itemId)
          ? match.itemId
          : null;
      const reason =
        match && typeof match.reason === "string" ? match.reason : "";
      return { raw, itemId, reason };
    });

    return NextResponse.json({ available: true, proposals });
  } catch {
    return NextResponse.json({ available: false, proposals: [] });
  }
}
