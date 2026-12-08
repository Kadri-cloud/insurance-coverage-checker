"use client";

import { useState } from "react";
import { fmtAED } from "@/engine/format";
import type { Adjudication } from "@/engine/types";
import { DocLetterhead, DocOverlay } from "./DocOverlay";

/**
 * Prior authorization request letter to the TPA, pre-filled from the
 * adjudication: items, codes, estimated cover, and the clauses that make the
 * request necessary. The clinical justification stays editable — that part is
 * the physician's voice, not the engine's.
 */
export function PreAuthOverlay({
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
  const { patient, policy, decisions } = adjudication;
  const pending = decisions.filter((d) => d.pendingApproval);
  const [justification, setJustification] = useState(
    "Persistent symptoms despite conservative management; investigation/treatment required to guide ongoing care." +
      (patient.conditions.length > 0
        ? ` Relevant history: ${patient.conditions
            .map((c) => `${c.label} (${c.icd})`)
            .join(", ")}.`
        : ""),
  );

  const authClauses = [
    ...new Set(
      pending.flatMap((d) => d.citations.map((c) => c.ref)),
    ),
  ];
  const processClause = policy.clauses.find(
    (c) => c.ref === policy.preAuthProcessClauseRef,
  );

  return (
    <DocOverlay onClose={onClose}>
      <DocLetterhead
        title="Prior Authorization Request"
        reference={`Ref ${reference} · ${generatedAt}`}
      />

      <div className="mb-6 text-[12.5px] leading-relaxed text-ink">
        <p>
          To: <span className="font-medium">{policy.tpa}</span> — Prior
          Authorization Desk
          <br />
          Re: <span className="font-medium">{patient.name}</span>, Member ID{" "}
          <span className="font-mono">{patient.memberId}</span>,{" "}
          {policy.insurer} {policy.planName}
        </p>
        <p className="mt-4">
          We request prior authorization for the following services prescribed
          today. Under the member&apos;s Table of Benefits these services are
          covered subject to your prior authorization
          {authClauses.length > 0 && (
            <> (clauses {authClauses.join(", ")})</>
          )}
          .
        </p>
      </div>

      <table className="mb-6 w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-y border-ink/60 text-left">
            <th className="py-2 pr-3 font-medium">Service</th>
            <th className="py-2 pr-3 font-medium">Code</th>
            <th className="py-2 pr-3 text-right font-medium">Charge</th>
            <th className="py-2 text-right font-medium">Estimated cover</th>
          </tr>
        </thead>
        <tbody>
          {pending.map((d, i) => (
            <tr key={i} className="border-b border-line">
              <td className="py-2 pr-3">{d.line.item.name}</td>
              <td className="py-2 pr-3 font-mono text-[11px]">
                {d.line.item.code.system} {d.line.item.code.value}
              </td>
              <td className="py-2 pr-3 text-right font-mono">
                {fmtAED(d.grossAmount)}
              </td>
              <td className="py-2 text-right font-mono">{fmtAED(d.insurerPays)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mb-6">
        <label
          htmlFor="justification"
          className="mb-1.5 block text-[10.5px] font-medium tracking-wider text-ink-faint uppercase"
        >
          Clinical justification (editable before printing)
        </label>
        <textarea
          id="justification"
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
          rows={4}
          className="w-full resize-y rounded-lg border border-line bg-ground/50 p-3 font-doc text-[13px] leading-relaxed text-ink focus:border-primary/50 focus:outline-none print:border-none print:bg-white print:p-0"
        />
      </div>

      {processClause && (
        <p className="mb-8 text-[12px] leading-relaxed text-ink-soft">
          Per clause {processClause.ref} of the policy wording, we look forward
          to your determination within the agreed service standard. Please quote
          reference <span className="font-mono">{reference}</span> in your
          authorization.
        </p>
      )}

      <div className="grid grid-cols-2 gap-10 text-[11px] text-ink-soft">
        <div className="border-t border-ink/50 pt-1.5">
          Prescribing physician — name, signature &amp; stamp
        </div>
        <div className="border-t border-ink/50 pt-1.5">Date</div>
      </div>
    </DocOverlay>
  );
}
