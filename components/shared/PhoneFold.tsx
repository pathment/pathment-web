'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

interface PhoneFoldProps {
  /** What is inside, e.g. "Filters". */
  label: string;
  /** How many of them are in use, so a folded filter is never a hidden one. */
  active?: number;
  /** Keep it open, e.g. while rows are selected and the tools act on them. */
  forceOpen?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}

/**
 * Controls that sit in a row on a wide screen and behind one button on a phone,
 * where stacked they pushed the list they belong to off the screen. From `sm`
 * up it adds nothing: the controls lay out in the parent as if it were not here.
 */
export function PhoneFold({ label, active = 0, forceOpen = false, icon, children }: PhoneFoldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const shown = open || forceOpen;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={forceOpen}
        aria-expanded={shown}
        aria-controls={id}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-card px-3 py-2 text-sm font-medium text-slate-700 sm:hidden"
      >
        {icon ?? <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
        {label}
        {active > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold tabular-nums text-white" aria-label={`${active} in use`}>{active}</span>}
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${shown ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id={id} className={`${shown ? 'grid' : 'hidden'} w-full grid-cols-2 items-center gap-2 sm:contents`}>
        {children}
      </div>
    </>
  );
}
