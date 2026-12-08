import type { Clause, Policy } from "@/engine/types";

/**
 * A quoted policy clause, set like a cutting from the printed policy schedule:
 * warm paper, document serif — the policy speaking in its own voice.
 */
export function ClausePaper({
  clause,
  policy,
}: {
  clause: Clause;
  policy: Policy;
}) {
  return (
    <figure className="rounded-lg border border-paper-line bg-paper px-4 py-3.5">
      <figcaption className="mb-1.5 font-mono text-[10.5px] font-medium tracking-wider text-paper-ink/70 uppercase">
        Clause {clause.ref} — {clause.title}
      </figcaption>
      <blockquote className="font-doc text-[14px] leading-relaxed text-paper-ink">
        “{clause.text}”
      </blockquote>
      <div className="mt-2 border-t border-paper-line pt-1.5 font-doc text-[11.5px] italic text-paper-ink/60">
        {policy.insurer} — {policy.planName}, Table of Benefits &amp; Policy Wording
      </div>
    </figure>
  );
}
