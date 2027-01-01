'use client';

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  /** Takes the question away, answered no, when it stops making sense (time ran out). */
  signal?: AbortSignal;
}

export interface PromptOptions extends ConfirmOptions {
  /** Above the box to type in. */
  label: string;
  placeholder?: string;
  initial?: string;
  /** Nothing typed cannot be confirmed. */
  required?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;
type PromptFn = (options: PromptOptions) => Promise<string | null>;

const ConfirmContext = createContext<{ confirm: ConfirmFn; prompt: PromptFn } | null>(null);

/**
 * App-wide questions. Renders the shared ConfirmDialog and exposes two
 * imperative calls, in place of the browser's own confirm() and prompt(), so
 * every question looks and behaves the same.
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ConfirmOptions | PromptOptions | null>(null);
  // null: answered no. A string: yes, with what was typed.
  const resolverRef = useRef<((value: string | null) => void) | null>(null);

  const settle = useCallback((value: string | null) => {
    resolverRef.current?.(value);
    resolverRef.current = null;
    setState(null);
  }, []);

  const ask = useCallback((options: ConfirmOptions | PromptOptions) => {
    // One already open is answered no, so nothing waits on it for ever.
    resolverRef.current?.(null);
    setState(options);
    return new Promise<string | null>((resolve) => {
      resolverRef.current = resolve;
      options.signal?.addEventListener('abort', () => { if (resolverRef.current === resolve) settle(null); }, { once: true });
    });
  }, [settle]);

  const value = useMemo(() => ({
    confirm: (async (options) => (await ask(options)) !== null) as ConfirmFn,
    prompt: ask as PromptFn,
  }), [ask]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <ConfirmDialog
        open={state !== null}
        title={state?.title || ''}
        description={state?.description}
        confirmLabel={state?.confirmLabel}
        cancelLabel={state?.cancelLabel}
        variant={state?.variant}
        input={state && 'label' in state ? state : undefined}
        onConfirm={settle}
        onCancel={() => settle(null)}
      />
    </ConfirmContext.Provider>
  );
}

function useQuestions() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider');
  return ctx;
}

/**
 * Returns an async confirm() — `if (!(await confirm({ title, description, variant: 'danger' }))) return;`
 */
export function useConfirm(): ConfirmFn {
  return useQuestions().confirm;
}

/**
 * Returns an async prompt() for one line of text. `null` means they cancelled,
 * which is not the same as an empty answer: stop when you get it.
 */
export function usePrompt(): PromptFn {
  return useQuestions().prompt;
}
