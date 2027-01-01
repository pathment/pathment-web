'use client';

import { useId, useState } from 'react';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';
import { CHEATING_LABEL, type CheatingResult } from '@/lib/assessments/decisions';
import { applicationApi } from '@/lib/services/intake-api';
import { extractApiErrorMessage } from '@/lib/utils/api-error';

const OPTIONS: { value: CheatingResult; label: string; on: string }[] = [
  { value: null, label: CHEATING_LABEL.unchecked, on: 'bg-slate-600 text-white' },
  { value: 'clear', label: CHEATING_LABEL.clear, on: 'bg-emerald-700 text-white' },
  { value: 'suspected', label: CHEATING_LABEL.suspected, on: 'bg-rose-700 text-white' },
];

/** Did they cheat? The team's answer and a private note. Mount it with the applicant's id as its key. */
export function CheatingCheck({ applicationId, result, note, onSaved }: {
  applicationId: string;
  result?: CheatingResult;
  note?: string | null;
  onSaved: () => Promise<void> | void;
}) {
  const id = useId();
  const [picked, setPicked] = useState<CheatingResult>(result ?? null);
  const [text, setText] = useState(note ?? '');
  const [saved, setSaved] = useState(note ?? '');
  const [saving, setSaving] = useState(false);

  const save = async (next: CheatingResult, nextNote: string) => {
    const before = picked;
    setPicked(next);
    setSaving(true);
    try {
      await applicationApi.setCheatingCheck(applicationId, next, nextNote);
      setSaved(nextNote);
      await onSaved();
    } catch (e) {
      setPicked(before);
      toast.error(extractApiErrorMessage(e, 'Could not save the cheating check'));
    } finally { setSaving(false); }
  };

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 id={`${id}-title`} className="text-sm font-medium text-slate-900">Cheating check</h3>
        <div role="group" aria-labelledby={`${id}-title`} className="flex flex-wrap rounded-lg border border-slate-200 bg-card p-0.5">
          {OPTIONS.map((o) => (
            <button key={o.label} type="button" aria-pressed={picked === o.value} disabled={saving} onClick={() => { if (o.value !== picked) void save(o.value, text.trim()); }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${picked === o.value ? o.on : 'text-slate-600 hover:text-slate-900'}`}>
              {o.label}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Lock className="h-3 w-3" />Only admins see this</span>
        <span aria-live="polite" className="text-xs text-slate-500">{saving ? 'Saving' : ''}</span>
      </div>
      {(picked || text) && (
        <div>
          <label htmlFor={`${id}-note`} className="mb-1 block text-xs text-slate-500">Private note. It saves when you leave the box.</label>
          <textarea id={`${id}-note`} rows={2} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)}
            onBlur={() => { if (text.trim() !== saved.trim()) void save(picked, text.trim()); }}
            placeholder={picked === 'suspected' ? 'What did you see, and where?' : ''}
            className="w-full resize-y rounded-lg border border-slate-200 bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
      )}
    </section>
  );
}
