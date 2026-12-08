"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  Info,
  Repeat,
  X,
} from "lucide-react";
import { useState } from "react";
import { fmtAED } from "@/engine/format";
import type { Decision, Policy, TraceOutcome } from "@/engine/types";
import { ClausePaper } from "./ClausePaper";
import { KindIcon, VerdictChip } from "./verdicts";

const TRACE_ICONS: Record<
  TraceOutcome,
  { icon: typeof Check; className: string }
> = {
  pass: { icon: Check, className: "text-good" },
  flag: { icon: CircleAlert, className: "text-warn" },
  fail: { icon: X, className: "text-bad" },
  note: { icon: Info, className: "text-ink-faint" },
};

export function DecisionCard({
  decision,
  policy,
  index,
  onSwap,
}: {
  decision: Decision;
  policy: Policy;
  index: number;
  onSwap?: (lineIndex: number, altItemId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const { line, verdict } = decision;

  return (
    <div
      className="rise overflow-hidden rounded-xl border border-line bg-card"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-ground/50"
      >
        <KindIcon kind={line.item.kind} className="shrink-0 text-ink-faint" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-medium text-ink">
            {line.item.name}
            {line.qty > 1 && (
              <span className="ml-1.5 font-mono text-[11.5px] text-ink-soft">
                × {line.qty}
              </span>
            )}
          </div>
          <div className="truncate font-mono text-[11px] text-ink-faint">
            {line.item.code.system} {line.item.code.value} · {fmtAED(decision.grossAmount)}
          </div>
        </div>
        <div className="hidden text-right sm:block">
          <div className="font-mono text-[12px] text-ink">
            {decision.pendingApproval && (
              <span className="mr-1 text-[10px] text-warn uppercase">est.</span>
            )}
            {fmtAED(decision.insurerPays)}
          </div>
          <div className="text-[10.5px] text-ink-faint">insurer pays</div>
        </div>
        <div className="hidden text-right sm:block">
          <div className="font-mono text-[12px] text-ink">
            {fmtAED(decision.patientPays)}
          </div>
          <div className="text-[10.5px] text-ink-faint">patient pays</div>
        </div>
        <VerdictChip verdict={verdict} />
        <ChevronDown
          size={16}
          className={`shrink-0 text-ink-faint transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-line-soft px-4 py-4">
          <p className="text-[13.5px] font-medium text-ink">{decision.headline}</p>

          {/* The rule-by-rule determination — the audit trail. */}
          <div>
            <h3 className="mb-2 font-mono text-[10.5px] font-medium tracking-wider text-ink-faint uppercase">
              How this was determined
            </h3>
            <ol className="space-y-1.5">
              {decision.trace.map((step, i) => {
                const { icon: Icon, className } = TRACE_ICONS[step.outcome];
                return (
                  <li key={i} className="flex items-start gap-2.5">
                    <Icon size={14} className={`mt-0.5 shrink-0 ${className}`} aria-hidden />
                    <div className="min-w-0 text-[12.5px] leading-snug">
                      <span className="font-medium text-ink">{step.rule}.</span>{" "}
                      <span className="text-ink-soft">{step.detail}</span>
                      {step.clauseRef && (
                        <span className="ml-1.5 rounded border border-line bg-ground px-1 py-px font-mono text-[10px] text-ink-soft whitespace-nowrap">
                          cl. {step.clauseRef}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* The maths. */}
          {decision.math.length > 0 && (
            <div className="rounded-lg border border-line-soft bg-ground/60 px-4 py-3">
              <dl className="space-y-1">
                {decision.math.map((row, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-4">
                    <dt className="text-[12px] text-ink-soft">{row.label}</dt>
                    <dd className="font-mono text-[12px] text-ink">
                      {row.amount != null ? fmtAED(row.amount) : row.note}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* The policy speaking in its own voice. */}
          {decision.citations.length > 0 && (
            <div className="space-y-2">
              {decision.citations.map((clause) => (
                <ClausePaper key={clause.ref} clause={clause} policy={policy} />
              ))}
            </div>
          )}

          {decision.alternative && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-warn/25 bg-warn-soft px-4 py-3">
              <p className="text-[12.5px] leading-snug text-ink">
                {decision.alternative.note}
              </p>
              {onSwap && (
                <button
                  type="button"
                  onClick={() => onSwap(index, decision.alternative!.item.id)}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-primary-deep"
                >
                  <Repeat size={13} aria-hidden />
                  Swap &amp; re-check
                </button>
              )}
            </div>
          )}

          {decision.nextStep && !decision.alternative && (
            <p className="flex items-start gap-1.5 text-[12.5px] text-ink-soft">
              <ArrowRight size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden />
              {decision.nextStep}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
