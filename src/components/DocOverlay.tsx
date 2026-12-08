"use client";

import { Printer, X } from "lucide-react";

/** Full-screen overlay that flattens to a clean A4-style sheet when printed. */
export function DocOverlay({
  onClose,
  children,
}: {
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="print-overlay fixed inset-0 z-50 overflow-y-auto bg-ink/40 p-4 sm:p-8">
      <div className="print-sheet mx-auto max-w-[820px] rounded-xl bg-white shadow-2xl">
        <div className="no-print flex items-center justify-end gap-2 border-b border-line px-5 py-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-primary-deep"
          >
            <Printer size={14} aria-hidden />
            Print / save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document"
            className="rounded-lg border border-line p-1.5 text-ink-soft transition-colors hover:text-ink"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
        <div className="px-8 py-8 sm:px-10">{children}</div>
      </div>
    </div>
  );
}

export function DocLetterhead({ title, reference }: { title: string; reference: string }) {
  return (
    <header className="mb-7 border-b-2 border-ink pb-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-display text-[19px] font-bold tracking-tight text-ink">
            Al Noor Medical Group
          </div>
          <div className="text-[12px] text-ink-soft">
            Ambulatory Care Centre · Dubai Healthcare City · DHA Facility 5501-B
          </div>
        </div>
        <div className="text-right">
          <div className="font-display text-[15px] font-semibold text-primary-deep">
            Daleel <span className="font-doc">دليل</span>
          </div>
          <div className="text-[10.5px] text-ink-faint">
            every decision with its evidence
          </div>
        </div>
      </div>
      <h1 className="mt-5 font-display text-[22px] font-bold tracking-tight text-ink">
        {title}
      </h1>
      <div className="mt-1 font-mono text-[11.5px] text-ink-soft">{reference}</div>
    </header>
  );
}
