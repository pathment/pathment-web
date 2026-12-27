'use client';

import { useId, useRef, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useScrollLock } from '@/lib/hooks/useScrollLock';
import { useDialog } from './useDialog';

const SIZES = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-5xl' } as const;

interface ModalProps {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  size?: keyof typeof SIZES;
  /** Saving: Escape, the backdrop and the X wait until it is done. */
  busy?: boolean;
  /** Makes the pop-up a form, so Enter in a field submits it. */
  onSubmit?: (e: FormEvent) => void;
  /** Cancel, then the main action last. */
  footer?: ReactNode;
  children?: ReactNode;
}

/**
 * The one pop-up, for a short question or something to look at in the middle
 * of the page. A form of any length belongs in a Drawer, and a plain yes or no
 * in useConfirm. Mount it to open it, unmount it to close it.
 */
export function Modal({ title, subtitle, onClose, size = 'sm', busy = false, onSubmit, footer, children }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const close = () => { if (!busy) onClose(); };
  useScrollLock();
  useDialog(panel, true, close);

  if (typeof document === 'undefined') return null;

  const body = (
    <>
      {children && <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>}
      {footer && (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-6 py-4 dark:border-slate-700">{footer}</div>
      )}
    </>
  );

  return createPortal(
    // The click stops here: React would otherwise pass it on to whatever row or card opened this.
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] dark:bg-black/70" onClick={close} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative flex max-h-[88vh] w-full ${SIZES[size]} flex-col overflow-hidden rounded-2xl border border-slate-200 bg-card shadow-2xl outline-none dark:border-slate-700`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <div className="min-w-0">
            <h2 id={titleId} className="break-words font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={close} disabled={busy} aria-label="Close" className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        {onSubmit ? <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">{body}</form> : body}
      </div>
    </div>,
    document.body,
  );
}

/** The two buttons a pop-up or drawer ends with. */
export const cancelButton = 'rounded-xl border border-slate-200 bg-card px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
export const primaryButton = 'inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50';
export const dangerButton = 'inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50';
