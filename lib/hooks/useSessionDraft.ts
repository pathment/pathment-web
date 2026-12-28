import { useCallback, useEffect, useState } from 'react';

/**
 * Keeps what somebody has typed into a long form through a refresh or a step
 * back. It lives in this tab only and goes when the tab closes. Pass a null key
 * until you know whose draft it is.
 */
export function useSessionDraft<T>(key: string | null, value: T, restore: (saved: T) => void) {
  // The key whose draft has been read. Until then, nothing is written over it.
  const [readKey, setReadKey] = useState<string | null>(null);
  // Compared as text: a new object with the same answers is not a change, and
  // must not bring back a draft that was just cleared.
  const text = JSON.stringify(value);

  useEffect(() => {
    if (!key) return;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) restore(JSON.parse(saved) as T);
    } catch { /* no storage, or not ours: start empty */ }
    setReadKey(key);
    // Read once per key: `restore` is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!key || readKey !== key) return;
    try { sessionStorage.setItem(key, text); } catch { /* no storage */ }
  }, [key, readKey, text]);

  return useCallback(() => {
    try { if (key) sessionStorage.removeItem(key); } catch { /* no storage */ }
  }, [key]);
}
