"use client";

import { ClipboardList, Plus, Search, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { CATALOG } from "@/data/catalog";
import { fmtAED } from "@/engine/format";
import type { CatalogItem } from "@/engine/types";
import { KindIcon } from "./verdicts";

function searchCatalog(query: string): CatalogItem[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return CATALOG.filter((item) =>
    [item.name, item.subtitle ?? "", ...(item.synonyms ?? [])].some((s) =>
      s.toLowerCase().includes(q),
    ),
  ).slice(0, 7);
}

export function RxComposer({
  text,
  onTextChange,
  onLoadSample,
  onCheck,
  hasSample,
}: {
  text: string;
  onTextChange: (t: string) => void;
  onLoadSample: () => void;
  onCheck: () => void;
  hasSample: boolean;
}) {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => searchCatalog(query), [query]);
  const lineCount = text.split(/\r?\n/).filter((l) => l.trim()).length;

  const addItem = (item: CatalogItem) => {
    onTextChange(text.trim().length > 0 ? `${text.trimEnd()}\n${item.name}` : item.name);
    setQuery("");
  };

  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold tracking-wide text-ink uppercase">
          <ClipboardList size={15} className="text-primary" aria-hidden />
          Prescription
        </h2>
        {hasSample && (
          <button
            type="button"
            onClick={onLoadSample}
            className="rounded-lg border border-line px-2.5 py-1 text-[12px] text-ink-soft transition-colors hover:border-primary/40 hover:text-primary-deep"
          >
            Load sample prescription
          </button>
        )}
      </div>

      <textarea
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        rows={7}
        spellCheck={false}
        placeholder={"One item per line, exactly as you would write it:\nMetformin 500mg 1-0-1 x 30 days\nHbA1c\nMRI lumbar spine"}
        className="mt-3 w-full resize-y rounded-xl border border-line bg-ground/60 p-3.5 font-mono text-[13px] leading-relaxed text-ink placeholder:text-ink-faint focus:border-primary/50 focus:outline-none"
      />

      <div className="relative mt-2.5">
        <div className="flex items-center gap-2 rounded-lg border border-line px-3 py-2">
          <Search size={14} className="shrink-0 text-ink-faint" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Quick add — search medicines, labs, imaging…"
            className="w-full bg-transparent text-[12.5px] text-ink placeholder:text-ink-faint focus:outline-none"
          />
        </div>
        {matches.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-card shadow-lg">
            {matches.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => addItem(item)}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-primary-soft"
                >
                  <KindIcon kind={item.kind} className="shrink-0 text-ink-faint" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-ink">
                      {item.name}
                    </span>
                    {item.subtitle && (
                      <span className="block truncate text-[11px] text-ink-faint">
                        {item.subtitle}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] text-ink-soft">
                    {fmtAED(item.unitPrice)}
                  </span>
                  <Plus size={13} className="text-primary" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={onCheck}
        disabled={lineCount === 0}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Zap size={16} aria-hidden />
        Check coverage
        {lineCount > 0 && (
          <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px]">
            {lineCount} {lineCount === 1 ? "item" : "items"}
          </span>
        )}
      </button>
    </div>
  );
}
