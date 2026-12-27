'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/** What counts as an open dialog. The last one in the page is the one on top. */
const OPEN = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex="0"]';

/**
 * How every drawer, pop-up and confirm answers the keyboard: Escape closes the
 * one on top, Tab stays inside it, and closing puts the focus back where it was.
 *
 * `panel` must be the element carrying the dialog role, with tabIndex -1.
 * Something focused inside it already (an autoFocus field) keeps the focus.
 */
export function useDialog(
  panel: RefObject<HTMLElement | null>,
  active: boolean,
  onEscape: () => void,
  /** Wait this long before focusing, for a panel that slides in. */
  focusDelay = 0,
) {
  // Read before anything inside takes the focus with autoFocus, or there would be nowhere to send it back to.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : document.activeElement));
  const escape = useRef(onEscape);
  useEffect(() => { escape.current = onEscape; });

  useEffect(() => {
    if (!active) return;
    const now = panel.current?.contains(document.activeElement) ? opener : document.activeElement;
    const before = now instanceof HTMLElement ? now : null;

    const onKey = (e: KeyboardEvent) => {
      // A menu open inside the dialog takes its own Escape first.
      if (e.defaultPrevented || !panel.current) return;
      const open = document.querySelectorAll(OPEN);
      if (open[open.length - 1] !== panel.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        escape.current();
      }
      if (e.key !== 'Tab') return;
      const targets = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
      if (!targets.length) {
        e.preventDefault();
        panel.current.focus();
        return;
      }
      const first = targets[0];
      const last = targets[targets.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (at === last || at === panel.current)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    const timer = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    }, focusDelay);
    return () => {
      document.removeEventListener('keydown', onKey);
      clearTimeout(timer);
      if (before?.isConnected) before.focus();
    };
  }, [active, focusDelay, opener, panel]);
}
