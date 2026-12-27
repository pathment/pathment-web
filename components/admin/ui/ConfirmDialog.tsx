'use client';

import { useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useScrollLock } from '@/lib/hooks/useScrollLock';
import { useDialog } from '@/components/shared/useDialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Given what was typed when `input` is set. */
  onConfirm: (value: string) => void;
  onCancel: () => void;
  loading?: boolean;
  variant?: 'default' | 'danger';
  /** Ask for one line of text as well. */
  input?: { label: string; placeholder?: string; initial?: string; required?: boolean };
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  return props.open && typeof document !== 'undefined' ? createPortal(<OpenConfirm {...props} />, document.body) : null;
}

function OpenConfirm({
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
  variant = 'default',
  input,
}: ConfirmDialogProps) {
  const panel = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(input?.initial ?? '');
  const danger = variant === 'danger';
  const cancel = () => { if (!loading) onCancel(); };
  useScrollLock();
  useDialog(panel, true, cancel);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading) onConfirm(value.trim());
  };

  return (
    // Above every drawer: a question asked from inside one has to be on top of it.
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={cancel} aria-hidden="true" />

      {/* The one confirm in the product: every destructive action goes through it.
          Enter answers whichever button has the focus, so a dangerous one starts
          on Cancel and a harmless one on its action. */}
      <form
        ref={panel}
        onSubmit={submit}
        noValidate
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={description ? 'confirm-dialog-description' : undefined}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md rounded-2xl bg-card p-6 shadow-xl outline-none"
      >
        <div className="flex items-start gap-4">
          {danger && (
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 id="confirm-dialog-title" className="mb-1 break-words font-semibold text-slate-900">{title}</h2>
            {description && (
              <p id="confirm-dialog-description" className="whitespace-pre-line text-sm text-slate-500">{description}</p>
            )}
            {input && (
              <div className="mt-4">
                <label htmlFor="confirm-dialog-input" className="mb-1 block text-sm font-medium text-slate-700">{input.label}</label>
                <input
                  id="confirm-dialog-input"
                  autoFocus
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={input.placeholder}
                  className="w-full rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            autoFocus={danger && !input}
            onClick={cancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-card border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            autoFocus={!danger && !input}
            disabled={loading || (!!input?.required && !value.trim())}
            className={`px-4 py-2 text-sm font-medium text-white rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 flex items-center gap-2 ${danger ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' : 'bg-brand-600 hover:bg-brand-700 focus:ring-brand-500'}`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
