import type { Patient, Policy } from "@/engine/types";

const THEMES = {
  emerald:
    "linear-gradient(135deg, #08443a 0%, #0c6b5a 55%, #148066 100%)",
  indigo:
    "linear-gradient(135deg, #23295e 0%, #333f8c 55%, #4152ad 100%)",
} as const;

/** The member's insurance card, drawn like the physical card in their wallet. */
export function MemberCard({
  patient,
  policy,
}: {
  patient: Patient;
  policy: Policy;
}) {
  return (
    <div
      className="relative flex aspect-[1.66] w-full max-w-[380px] flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-lg"
      style={{ background: THEMES[policy.cardTheme] }}
    >
      {/* quiet geometry, like the guilloché on the physical card */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.10]"
        style={{
          background:
            "radial-gradient(circle at 82% 18%, white 0 1.5px, transparent 1.5px) 0 0/26px 26px",
        }}
      />
      <div className="flex items-start justify-between">
        <div>
          <div className="font-display text-[15px] font-semibold tracking-tight">
            {policy.insurer}
          </div>
          <div className="text-[11.5px] text-white/75">{policy.planName}</div>
        </div>
        <div className="rounded-md bg-white/15 px-2 py-1 font-mono text-[10px] uppercase tracking-wider">
          {policy.regulator.match(/\(([^)]+)\)/)?.[1] ?? policy.regulator}
        </div>
      </div>

      {/* chip */}
      <div className="h-7 w-9 rounded-[5px] border border-white/40 bg-gradient-to-br from-white/45 to-white/15" />

      <div>
        <div className="font-mono text-[15px] tracking-[0.14em]">
          {patient.memberId}
        </div>
        <div className="mt-2 flex items-end justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/60">
              Member
            </div>
            <div className="text-[13.5px] font-medium">{patient.name}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-white/60">
              Network
            </div>
            <div className="text-[12px]">{policy.network.split(" ")[0]}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-white/60">
              Valid thru
            </div>
            <div className="font-mono text-[12px]">
              {policy.periodEnd.slice(5, 7)}/{policy.periodEnd.slice(2, 4)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
