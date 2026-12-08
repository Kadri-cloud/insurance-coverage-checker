"use client";

import {
  CircleAlert,
  FileText,
  Loader2,
  ScrollText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useRef, useState } from "react";
import { CATALOG, CATALOG_BY_ID } from "@/data/catalog";
import { PATIENTS } from "@/data/patients";
import { DEMO_AS_OF, POLICIES_BY_ID } from "@/data/policies";
import { adjudicate } from "@/engine/adjudicate";
import { fmtAED } from "@/engine/format";
import { parseRx } from "@/engine/parse";
import type { Adjudication, RxLine } from "@/engine/types";
import { BenefitsSnapshot } from "@/components/BenefitsSnapshot";
import { DecisionCard } from "@/components/DecisionCard";
import { MemberCard } from "@/components/MemberCard";
import { PreAuthOverlay } from "@/components/PreAuthOverlay";
import { ReportOverlay } from "@/components/ReportOverlay";
import { RxComposer } from "@/components/RxComposer";

type CheckState = {
  adjudication: Adjudication;
  reference: string;
  generatedAt: string;
};

type AiProposal = { raw: string; itemId: string; reason: string };
type AiState = "idle" | "loading" | "done" | "off";

const AVATAR_BG = { emerald: "bg-primary", indigo: "bg-[#333f8c]" } as const;

export default function Home() {
  const [patientId, setPatientId] = useState(PATIENTS[0].id);
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<CheckState | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [showLetter, setShowLetter] = useState(false);
  const [aiProposals, setAiProposals] = useState<AiProposal[]>([]);
  const [aiState, setAiState] = useState<AiState>("idle");
  const refCounter = useRef(140);
  const aiRequest = useRef(0);

  const patient = PATIENTS.find((p) => p.id === patientId)!;
  const policy = POLICIES_BY_ID[patient.policyId];

  const runCheck = (lines: RxLine[], unmatched: string[], keepAi = false) => {
    const asOf = DEMO_AS_OF;
    refCounter.current += 1;
    setChecked({
      adjudication: adjudicate(lines, unmatched, patient, policy, asOf),
      reference: `DLL-${asOf.replaceAll("-", "")}-${refCounter.current}`,
      generatedAt: new Date().toLocaleString("en-AE", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    });
    if (keepAi) return;

    setAiProposals([]);
    if (unmatched.length === 0) {
      setAiState("idle");
      return;
    }
    setAiState("loading");
    const request = ++aiRequest.current;
    fetch("/api/identify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines: unmatched }),
    })
      .then((r) => r.json())
      .then(
        (data: {
          available: boolean;
          proposals: { raw: string; itemId: string | null; reason: string }[];
        }) => {
          if (aiRequest.current !== request) return;
          setAiProposals(
            data.proposals.filter((p): p is AiProposal => p.itemId != null),
          );
          setAiState(data.available ? "done" : "off");
        },
      )
      .catch(() => {
        if (aiRequest.current === request) setAiState("off");
      });
  };

  const onCheck = () => {
    const { lines, unmatched } = parseRx(text, CATALOG);
    runCheck(lines, unmatched);
  };

  const onSwap = (lineIndex: number, altItemId: string) => {
    if (!checked) return;
    const alt = CATALOG_BY_ID[altItemId];
    const lines = checked.adjudication.decisions.map((d, i) =>
      i === lineIndex ? { raw: alt.name, item: alt, qty: 1 } : d.line,
    );
    setText(lines.map((l) => l.raw).join("\n"));
    runCheck(lines, checked.adjudication.unmatched, true);
  };

  const onConfirmAi = (proposal: AiProposal) => {
    if (!checked) return;
    const lines: RxLine[] = [
      ...checked.adjudication.decisions.map((d) => d.line),
      {
        raw: proposal.raw,
        item: CATALOG_BY_ID[proposal.itemId],
        qty: 1,
        aiNote: proposal.reason,
      },
    ];
    const unmatched = checked.adjudication.unmatched.filter(
      (u) => u !== proposal.raw,
    );
    setAiProposals((prev) => prev.filter((p) => p.raw !== proposal.raw));
    runCheck(lines, unmatched, true);
  };

  const onDismissAi = (raw: string) => {
    setAiProposals((prev) => prev.filter((p) => p.raw !== raw));
  };

  const selectPatient = (id: string) => {
    setPatientId(id);
    setText("");
    setChecked(null);
    setAiProposals([]);
    setAiState("idle");
  };

  const totals = checked?.adjudication.totals;

  return (
    <>
      <div className="no-print min-h-screen">
        <header className="sticky top-0 z-30 border-b border-line bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-[20px] font-bold tracking-tight text-primary-deep">
              Daleel
            </span>
            <span className="font-doc text-[17px] text-primary/70">دليل</span>
            <span className="hidden text-[12px] text-ink-faint sm:inline">
              every coverage decision with its evidence
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-[12px] text-ink-soft md:inline">
              Al Noor Medical Group · Insurance desk
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-1 font-mono text-[10.5px] text-primary-deep uppercase tracking-wide">
              <ShieldCheck size={12} aria-hidden />
              deterministic engine v1.0
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1380px] grid-cols-1 gap-5 p-5 lg:grid-cols-[280px_1fr]">
        {/* Patient rail */}
        <aside>
          <h2 className="mb-2.5 px-1 text-[11px] font-semibold tracking-wider text-ink-faint uppercase">
            Today&apos;s patients
          </h2>
          <ul className="flex flex-col gap-2">
            {PATIENTS.map((p) => {
              const pol = POLICIES_BY_ID[p.policyId];
              const selected = p.id === patientId;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => selectPatient(p.id)}
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? "border-primary/50 bg-card shadow-sm"
                        : "border-line bg-card/60 hover:border-primary/30 hover:bg-card"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12.5px] font-semibold text-white ${AVATAR_BG[pol.cardTheme]}`}
                    >
                      {p.name.split(" ").filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join("")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {p.name}
                      </span>
                      <span className="block truncate text-[11px] text-ink-faint">
                        {p.age} · {p.sex} · {pol.insurer}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 px-1 text-[11px] leading-relaxed text-ink-faint">
            Demo data. Patients, insurers and policies are fictional; the policy
            wording and rules mirror real UAE market plans.
          </p>
        </aside>

        {/* Workbench */}
        <section className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,380px)_1fr]">
            <MemberCard patient={patient} policy={policy} />
            <BenefitsSnapshot patient={patient} policy={policy} />
          </div>

          <RxComposer
            text={text}
            onTextChange={setText}
            onLoadSample={() => setText(patient.sampleRx)}
            onCheck={onCheck}
            hasSample={patient.sampleRx.length > 0}
          />

          {!checked ? (
            <div className="rounded-2xl border border-dashed border-line bg-card/50 px-6 py-10 text-center">
              <ScrollText size={22} className="mx-auto mb-2.5 text-ink-faint" aria-hidden />
              <p className="text-[13.5px] text-ink-soft">
                Enter the prescription and check coverage. Every line comes back
                with a verdict, the arithmetic, and the policy clause that proves
                it.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <h2 className="font-display text-[16px] font-semibold text-ink">
                  Determination
                </h2>
                <span className="font-mono text-[11.5px] text-ink-faint">
                  {checked.reference} · {checked.generatedAt}
                </span>
              </div>

              {checked.adjudication.unmatched.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-warn/25 bg-warn-soft px-4 py-3">
                  <CircleAlert size={15} className="mt-0.5 shrink-0 text-warn" aria-hidden />
                  <div className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-medium">
                        Not recognized — no determination made
                      </span>
                      {aiState === "loading" && (
                        <span className="flex items-center gap-1.5 text-ink-soft">
                          <Loader2 size={12} className="animate-spin" aria-hidden />
                          Asking the AI assistant to identify…
                        </span>
                      )}
                    </div>
                    <ul className="mt-1.5 space-y-2.5">
                      {checked.adjudication.unmatched.map((raw) => {
                        const proposal = aiProposals.find((p) => p.raw === raw);
                        return (
                          <li key={raw}>
                            <span className="font-mono text-[12px]">{raw}</span>
                            {proposal ? (
                              <div className="mt-1.5 rounded-lg border border-primary/25 bg-card px-3.5 py-3">
                                <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium tracking-wider text-primary-deep uppercase">
                                  <Sparkles size={12} aria-hidden />
                                  AI identified — confirm to include
                                </div>
                                <p className="mt-1 text-[12.5px] text-ink">
                                  <span className="font-medium">
                                    {CATALOG_BY_ID[proposal.itemId].name}
                                  </span>{" "}
                                  <span className="text-ink-soft">
                                    — {proposal.reason}
                                  </span>
                                </p>
                                <div className="mt-2 flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onConfirmAi(proposal)}
                                    className="rounded-lg bg-primary px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-primary-deep"
                                  >
                                    Confirm &amp; re-check
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDismissAi(raw)}
                                    className="rounded-lg border border-line px-3 py-1.5 text-[12px] text-ink-soft transition-colors hover:text-ink"
                                  >
                                    Dismiss
                                  </button>
                                </div>
                              </div>
                            ) : aiState === "done" ? (
                              <span className="block text-ink-soft">
                                The AI assistant could not identify this either —
                                check the spelling or add it via quick add.
                              </span>
                            ) : aiState === "off" ? (
                              <span className="block text-ink-soft">
                                Check the spelling or add it via quick add — nothing
                                is ever guessed. (AI identification is off; set
                                OPENROUTER_API_KEY to enable it.)
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}

              {checked.adjudication.decisions.map((d, i) => (
                <DecisionCard
                  key={`${checked.reference}-${i}`}
                  decision={d}
                  policy={policy}
                  index={i}
                  onSwap={onSwap}
                />
              ))}

              {totals && checked.adjudication.decisions.length > 0 && (
                <div className="rise rounded-2xl border border-line bg-card p-5" style={{ animationDelay: `${checked.adjudication.decisions.length * 70}ms` }}>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="text-[10.5px] font-medium tracking-wider text-ink-faint uppercase">
                        Total charge
                      </div>
                      <div className="mt-0.5 font-mono text-[17px] text-ink">
                        {fmtAED(totals.gross)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-medium tracking-wider text-ink-faint uppercase">
                        Insurer pays
                      </div>
                      <div className="mt-0.5 font-mono text-[17px] text-ink">
                        {fmtAED(totals.insurer)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-medium tracking-wider text-ink-faint uppercase">
                        Patient pays
                      </div>
                      <div className="mt-0.5 font-mono text-[17px] text-ink">
                        {fmtAED(totals.patient)}
                      </div>
                    </div>
                  </div>
                  {totals.pendingCount > 0 && (
                    <p className="mt-2.5 text-[11.5px] text-ink-soft">
                      Includes {totals.pendingCount}{" "}
                      {totals.pendingCount === 1 ? "item" : "items"} at estimated
                      cover, pending prior authorization.
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2.5 border-t border-line-soft pt-4">
                    <button
                      type="button"
                      onClick={() => setShowReport(true)}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-primary-deep"
                    >
                      <FileText size={14} aria-hidden />
                      Determination report
                    </button>
                    {totals.pendingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowLetter(true)}
                        className="flex items-center gap-1.5 rounded-lg border border-primary/40 px-3.5 py-2 text-[12.5px] font-semibold text-primary-deep transition-colors hover:bg-primary-soft"
                      >
                        <ScrollText size={14} aria-hidden />
                        Prior auth request ({totals.pendingCount})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
        </main>
      </div>

      {checked && showReport && (
        <ReportOverlay
          adjudication={checked.adjudication}
          reference={checked.reference}
          generatedAt={checked.generatedAt}
          onClose={() => setShowReport(false)}
        />
      )}
      {checked && showLetter && (
        <PreAuthOverlay
          adjudication={checked.adjudication}
          reference={`PA-${checked.reference.slice(4)}`}
          generatedAt={checked.generatedAt}
          onClose={() => setShowLetter(false)}
        />
      )}
    </>
  );
}
