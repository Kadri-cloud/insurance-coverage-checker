import {
  Activity,
  CircleCheck,
  CircleX,
  Clock3,
  Coins,
  FlaskConical,
  Gauge,
  Percent,
  Pill,
  Repeat,
  ScanLine,
  ShieldOff,
  Syringe,
  type LucideIcon,
} from "lucide-react";
import type { CatalogItem, VerdictCode } from "@/engine/types";

/**
 * Three verdict families staff can triage at a glance:
 * pays (green) · needs action (amber) · not payable (red).
 * Identity always carried by icon + label, never colour alone.
 */
export type VerdictFamily = "pays" | "action" | "no";

export const VERDICT_META: Record<
  VerdictCode,
  { label: string; family: VerdictFamily; icon: LucideIcon }
> = {
  APPROVED: { label: "Approved", family: "pays", icon: CircleCheck },
  APPROVED_WITH_COPAY: { label: "Approved · copay", family: "pays", icon: Percent },
  PARTIALLY_COVERED: { label: "Partially covered", family: "action", icon: Coins },
  PRIOR_AUTH_REQUIRED: { label: "Prior auth required", family: "action", icon: Clock3 },
  GENERIC_SUBSTITUTION: { label: "Substitute generic", family: "action", icon: Repeat },
  LIMIT_EXHAUSTED: { label: "Limit exhausted", family: "no", icon: Gauge },
  EXCLUDED: { label: "Excluded", family: "no", icon: CircleX },
  NOT_COVERED: { label: "Not covered", family: "no", icon: ShieldOff },
};

const FAMILY_CLASSES: Record<VerdictFamily, string> = {
  pays: "text-good bg-good-soft border-good/25",
  action: "text-warn bg-warn-soft border-warn/25",
  no: "text-bad bg-bad-soft border-bad/25",
};

export function VerdictChip({ verdict }: { verdict: VerdictCode }) {
  const meta = VERDICT_META[verdict];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wide whitespace-nowrap ${FAMILY_CLASSES[meta.family]}`}
    >
      <Icon size={13} strokeWidth={2.25} aria-hidden />
      {meta.label}
    </span>
  );
}

const KIND_ICONS: Record<CatalogItem["kind"], LucideIcon> = {
  drug: Pill,
  lab: FlaskConical,
  imaging: ScanLine,
  procedure: Activity,
  vaccine: Syringe,
};

export function KindIcon({
  kind,
  className,
}: {
  kind: CatalogItem["kind"];
  className?: string;
}) {
  const Icon = KIND_ICONS[kind];
  return <Icon size={17} strokeWidth={1.9} className={className} aria-hidden />;
}
