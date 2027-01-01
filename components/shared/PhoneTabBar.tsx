'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import type { NavLink } from '@/lib/config/navigation';
import { useScrollLock } from '@/lib/hooks/useScrollLock';
import { workspacePath } from '@/lib/services/workspace-scope';

const TAB = 'flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500';

interface PhoneTabBarProps {
  tabs: NavLink[];
  isActive: (link: NavLink) => boolean;
  /** How many things are waiting behind a tab, and what they are. */
  badge: (link: NavLink) => { count: number; label: string; tone: string } | null;
  onNavigate: (link: NavLink) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  /** The rest of the menu, shown in a sheet above the tabs. */
  children: ReactNode;
}

/**
 * The main menu below `lg`: four tabs and More, always within reach of a thumb.
 * Its height is `--phone-tabs`, which the page and anything else pinned to the
 * bottom of the screen leave room for.
 */
export function PhoneTabBar({ tabs, isActive, badge, onNavigate, menuOpen, setMenuOpen, children }: PhoneTabBarProps) {
  const moreRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  useScrollLock(menuOpen);

  useEffect(() => {
    if (!menuOpen) return;
    sheetRef.current?.focus();
    const more = moreRef.current;
    const onKey = (e: KeyboardEvent) => {
      // A picker open inside the sheet closes itself first.
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      setMenuOpen(false);
      more?.focus();
    };
    // The sidebar takes over at `lg`, where an open sheet would lock a page nobody can see it on.
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => { if (wide.matches) setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => { window.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide); };
  }, [menuOpen, setMenuOpen]);

  // Somewhere that has no tab of its own belongs to More.
  const elsewhere = !tabs.some(isActive);

  return (
    <div className="lg:hidden">
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-[43] bg-black/40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <div
            ref={sheetRef}
            id="phone-menu"
            role="dialog"
            aria-label="Menu"
            tabIndex={-1}
            className="fixed inset-x-0 bottom-(--phone-tabs) z-[44] max-h-[calc(100dvh-var(--phone-tabs)-5rem)] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-card outline-none"
          >
            {children}
          </div>
        </>
      )}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-[44] h-(--phone-tabs) border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-lg auto-cols-fr grid-flow-col px-1 pt-0.5">
          {tabs.map((link) => {
            const Icon = link.icon;
            const active = !menuOpen && isActive(link);
            const waiting = badge(link);
            return (
              <Link
                key={link.path}
                href={workspacePath(link.path)}
                onClick={() => { onNavigate(link); setMenuOpen(false); }}
                aria-current={active ? 'page' : undefined}
                className={`${TAB} ${active ? 'text-brand-700 dark:text-brand-300' : 'text-muted-foreground'}`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {waiting && (
                    <span aria-label={waiting.label} className={`absolute -top-1.5 left-3 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white ${waiting.tone}`}>
                      {waiting.count > 99 ? '99+' : waiting.count}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate tracking-tight">{link.label}</span>
              </Link>
            );
          })}
          <button
            ref={moreRef}
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            className={`${TAB} ${menuOpen || elsewhere ? 'text-brand-700 dark:text-brand-300' : 'text-muted-foreground'}`}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            More
          </button>
        </div>
      </nav>
    </div>
  );
}
