import type { CatalogItem, RxLine } from "./types";

/**
 * Deterministic free-text prescription parser. Strips dosage/frequency noise
 * from each line, then fuzzy-matches the remaining tokens against the
 * catalogue (names, subtitles, synonyms). No AI, no network — the same input
 * always parses the same way.
 */

const STOP_WORDS = new Set([
  "od", "bd", "tds", "qid", "qds", "prn", "stat",
  "daily", "weekly", "monthly", "nocte", "morning", "evening", "night",
  "once", "twice", "thrice",
  "tab", "tabs", "tablet", "tablets", "cap", "caps", "capsule", "capsules",
  "pen", "pens", "syringe", "syringes", "sachet", "sachets", "inj", "injection",
  "x", "for", "take", "give", "days", "day", "weeks", "week",
  "sessions", "session", "course", "of", "and",
]);

const DOSE_RE = /^\d+(\.\d+)?(mg|mcg|g|ml|iu|unit|units)$/;
const SCHEDULE_RE = /^\d+(-\d+)+$/; // e.g. 1-0-1
const NUMBER_RE = /^\d+(\.\d+)?$/;

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9.-]+/g, " ").trim();
}

function contentTokens(s: string): string[] {
  return normalize(s)
    .split(/\s+/)
    .filter(
      (t) =>
        t.length > 0 &&
        !STOP_WORDS.has(t) &&
        !DOSE_RE.test(t) &&
        !SCHEDULE_RE.test(t) &&
        !NUMBER_RE.test(t),
    );
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[n];
}

function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)))
    return true;
  if (a.length >= 5 && b.length >= 5 && levenshtein(a, b) <= 2) return true;
  return false;
}

type Candidate = { item: CatalogItem; tokens: string[] };

function buildCorpus(catalog: CatalogItem[]): Candidate[] {
  const out: Candidate[] = [];
  for (const item of catalog) {
    const strings = [
      item.name,
      `${item.name} ${item.subtitle ?? ""}`,
      ...(item.synonyms ?? []),
    ];
    for (const s of strings) {
      const tokens = contentTokens(s);
      if (tokens.length > 0) out.push({ item, tokens });
    }
  }
  return out;
}

function extractQty(line: string): number {
  const m =
    line.match(/(?:x|×)\s*(\d+)/i) ?? line.match(/(\d+)\s*sessions?\b/i);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= 60) return n;
  }
  return 1;
}

export type ParseResult = { lines: RxLine[]; unmatched: string[] };

export function parseRx(text: string, catalog: CatalogItem[]): ParseResult {
  const corpus = buildCorpus(catalog);
  const lines: RxLine[] = [];
  const unmatched: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const raw = rawLine.replace(/^\s*(\d+[.)]\s*|[-•]\s*)/, "").trim();
    if (!raw) continue;

    const lineTokens = contentTokens(raw);
    if (lineTokens.length === 0) {
      unmatched.push(raw);
      continue;
    }

    let best: { item: CatalogItem; score: number } | null = null;
    for (const cand of corpus) {
      const matched = lineTokens.filter((lt) =>
        cand.tokens.some((ct) => tokensMatch(lt, ct)),
      ).length;
      const coverage =
        cand.tokens.filter((ct) =>
          lineTokens.some((lt) => tokensMatch(lt, ct)),
        ).length / cand.tokens.length;
      const matchRatio = matched / lineTokens.length;
      if (matchRatio < 0.5) continue;
      const score = matchRatio * 0.7 + coverage * 0.3;
      if (!best || score > best.score) best = { item: cand.item, score };
    }

    if (best) {
      const sessionBased = best.item.tags?.includes("session-based") ?? false;
      lines.push({ raw, item: best.item, qty: sessionBased ? extractQty(raw) : 1 });
    } else {
      unmatched.push(raw);
    }
  }

  return { lines, unmatched };
}
