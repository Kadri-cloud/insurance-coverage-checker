"use client";

import { fmtAED } from "@/engine/format";
import type { Adjudication } from "@/engine/types";
import { VERDICT_META } from "./verdicts";
import { DocLetterhead, DocOverlay } from "./DocOverlay";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium tracking-wider text-ink-faint uppercase">
        {label}
      </dt>
      <dd className="text-[12.5px] text-ink">{value}</dd>
    </div>
  );
}

/**
 * The Coverage Determination Report: every verdict with its clause citations,
 * arithmetic and rule trace — written to be handed to an auditor or a court.
 */
export function ReportOverlay({
  adjudication,
  reference,
  generatedAt,
  onClose,
}: {
  adjudication: Adjudication;
  reference: string;
  generatedAt: string;
  onClose: () => void;
}) {
  const { patient, policy, decisions, totals } = adjudication;

  return (
    <DocOverlay onClose={onClose}>
      <DocLetterhead
        title="Coverage Determination Report"
        reference={`Ref ${reference} · generated ${generatedAt}`}
      />

      <dl className="mb-7 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">
        <Field label="Patient" value={patient.name} />
        <Field label="Emirates ID" value={patient.emiratesId} />
        <Field label="Member ID" value={patient.memberId} />
        <Field label="Insurer" value={policy.insurer} />
        <Field label="Plan" value={`${policy.planName} · ${policy.network}`} />
        <Field
          label="Period of cover"
          value={`${policy.periodStart} to ${policy.periodEnd}`}
        />
      </dl>

      <table className="mb-2 w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-y border-ink/60 text-left">
            <th className="py-2 pr-2 font-medium">#</th>
            <th className="py-2 pr-3 font-medium">Item</th>
            <th className="py-2 pr-3 font-medium">Determination</th>
            <th className="py-2 pr-3 font-medium">Clauses</th>
            <th className="py-2 pr-3 text-right font-medium">Insurer</th>
            <th className="py-2 text-right font-medium">Patient</th>
          </tr>
        </thead>
        <tbody>
          {decisions.map((d, i) => (
            <tr key={i} className="border-b border-line align-top">
              <td className="py-2 pr-2 font-mono text-ink-soft">{i + 1}</td>
              <td className="py-2 pr-3">
                {d.line.item.name}
                {d.line.qty > 1 ? ` × ${d.line.qty}` : ""}
                <span className="block font-mono text-[10.5px] text-ink-faint">
                  {d.line.item.code.system} {d.line.item.code.value}
                </span>
              </td>
              <td className="py-2 pr-3">{VERDICT_META[d.verdict].label}</td>
              <td className="py-2 pr-3 font-mono text-[11px]">
                {d.citations.map((c) => c.ref).join(", ") || "—"}
              </td>
              <td className="py-2 pr-3 text-right font-mono">
                {fmtAED(d.insurerPays)}
                {d.pendingApproval ? "*" : ""}
              </td>
              <td className="py-2 text-right font-mono">{fmtAED(d.patientPays)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-b-2 border-ink/60 font-medium">
            <td colSpan={4} className="py-2 pr-3 text-right">
              Totals
            </td>
            <td className="py-2 pr-3 text-right font-mono">{fmtAED(totals.insurer)}</td>
            <td className="py-2 text-right font-mono">{fmtAED(totals.patient)}</td>
          </tr>
        </tfoot>
      </table>
      {totals.pendingCount > 0 && (
        <p className="mb-6 text-[11px] text-ink-soft">
          * Estimated cover, payable once prior authorization is granted.
        </p>
      )}

      <h2 className="mb-3 mt-8 font-display text-[15px] font-semibold text-ink">
        Basis of each determination
      </h2>
      <div className="space-y-6">
        {decisions.map((d, i) => (
          <section key={i} className="break-inside-avoid">
            <h3 className="text-[13px] font-semibold text-ink">
              {i + 1}. {d.line.item.name} — {VERDICT_META[d.verdict].label}
            </h3>
            <p className="mt-0.5 text-[12.5px] text-ink-soft">{d.headline}</p>
            <ol className="mt-2 space-y-1 pl-1">
              {d.trace.map((step, j) => (
                <li key={j} className="text-[11.5px] leading-snug text-ink-soft">
                  <span className="font-medium text-ink">{step.rule}:</span>{" "}
                  {step.detail}
                  {step.clauseRef ? ` [clause ${step.clauseRef}]` : ""}
                </li>
              ))}
            </ol>
            {d.citations.length > 0 && (
              <div className="mt-2.5 space-y-2 border-l-2 border-paper-line pl-3.5">
                {d.citations.map((c) => (
                  <blockquote key={c.ref} className="font-doc text-[12px] leading-relaxed text-paper-ink">
                    <span className="font-mono text-[10px] tracking-wider uppercase not-italic">
                      Clause {c.ref} — {c.title}:
                    </span>{" "}
                    “{c.text}”
                  </blockquote>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      <footer className="mt-9 border-t border-line pt-4 text-[11px] leading-relaxed text-ink-soft">
        <p>
          Each determination above was produced by the Daleel deterministic
          adjudication engine v1.0 by applying, in order, the eligibility,
          benefit, exclusion, formulary, limit and co-payment provisions of the{" "}
          {policy.insurer} {policy.planName} policy wording in force on the date
          of service. The engine is rule-based, not discretionary: identical
          inputs always produce identical determinations, and the full rule
          trace and clause citations are retained with this report.
        </p>
        <div className="mt-7 grid grid-cols-2 gap-10">
          <div className="border-t border-ink/50 pt-1.5">
            Prescribing physician — name, signature &amp; stamp
          </div>
          <div className="border-t border-ink/50 pt-1.5">
            Insurance desk officer — name &amp; signature
          </div>
        </div>
      </footer>
    </DocOverlay>
  );
}
