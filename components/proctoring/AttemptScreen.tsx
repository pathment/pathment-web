'use client';

import type { ReactNode } from 'react';
import { useScrollLock } from '@/lib/hooks/useScrollLock';

/** True while a quiz or interview has the screen: news waits in the bell instead of covering the clock. */
export const attemptOnScreen = () => typeof document !== 'undefined' && !!document.querySelector('[data-attempt]');

/**
 * A quiz or interview takes the whole window, above the app's own top bar and
 * menu. The covers and warnings of an attempt go inside it.
 */
export function AttemptScreen({ className = '', children }: { className?: string; children: ReactNode }) {
  useScrollLock();
  return <div data-attempt className={`fixed inset-0 z-[65] flex flex-col ${className}`}>{children}</div>;
}
