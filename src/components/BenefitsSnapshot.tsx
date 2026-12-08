import { AlertTriangle, HeartPulse } from "lucide-react";
import { CATEGORY_LABELS } from "@/engine/adjudicate";
import { fmtAED } from "@/engine/format";
import type { CategoryId, Patient, Policy } from "@/engine/types";

function Meter({
  label,
  used,
  total,
  unit,
}: {
  label: string;
  used: number;
  total: number;
  unit: "aed" | "sessions";
}) {
  const pct = Math.min(100, Math.round((used / total) * 100));
  const exhausted = used >= total;
  const nearLimit = !exhausted && pct >= 90;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12.5px] text-ink-soft">{label}</span>
        <span className="font-mono text-[11.5px] text-ink">
          {unit === "aed"
            ? `${fmtAED(used)} / ${fmtAED(total)}`
            : `${used} / ${total} sessions`}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full rounded-full bg-line-soft">
        <div
          className={`h-1.5 rounded-full ${exhausted ? "bg-bad" : "bg-primary"}`}
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
      </div>
      {(exhausted || nearLimit) && (
        <div
          className={`mt-1 flex items-center gap-1 text-[11px] ${exhausted ? "text-bad" : "text-warn"}`}
        >
          <AlertTriangle size={11} aria-hidden />
          {exhausted ? "Exhausted for this policy year" : "Approaching the limit"}
        </div>
      )}
    </div>
  );
}

/** Live picture of what this member has left: annual limit, sub-limits, sessions. */
export function BenefitsSnapshot({
  patient,
  policy,
}: {
  patient: Patient;
  policy: Policy;
}) {
  const subLimits = (
    Object.entries(policy.categories) as [
      CategoryId,
      NonNullable<Policy["categories"][CategoryId]>,
    ][]
  ).filter(([, b]) => b.annualSubLimit != null || b.sessionLimitPerYear != null);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-semibold tracking-wide text-ink uppercase">
          Benefit balances
        </h2>
        <span className="font-mono text-[11px] text-ink-faint">
          policy year {policy.periodStart.slice(0, 4)}
        </span>
      </div>

      <Meter
        label="Annual aggregate limit"
        used={patient.utilization.annualUsed}
        total={policy.annualLimit}
        unit="aed"
      />
      {subLimits.map(([cat, benefit]) =>
        benefit.sessionLimitPerYear != null ? (
          <Meter
            key={cat}
            label={CATEGORY_LABELS[cat]}
            used={patient.utilization.sessionsUsed[cat] ?? 0}
            total={benefit.sessionLimitPerYear}
            unit="sessions"
          />
        ) : (
          <Meter
            key={cat}
            label={`${CATEGORY_LABELS[cat]} sub-limit`}
            used={patient.utilization.categoryUsed[cat] ?? 0}
            total={benefit.annualSubLimit!}
            unit="aed"
          />
        ),
      )}

      <div className="border-t border-line-soft pt-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-ink-faint uppercase">
          <HeartPulse size={12} aria-hidden />
          Chronic disease register
        </div>
        {patient.conditions.length === 0 ? (
          <p className="text-[12.5px] text-ink-faint">No registered conditions.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {patient.conditions.map((c) => (
              <span
                key={c.icd}
                className="rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-[11.5px] text-primary-deep"
              >
                {c.label}
                <span className="ml-1.5 font-mono text-[10px] text-primary/70">
                  {c.icd}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
