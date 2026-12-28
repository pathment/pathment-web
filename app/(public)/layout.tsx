import '@/styles/public-appearance.css';
import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Public shell for the unauthenticated intake surface (program catalog, apply
 * forms, applicant status). Deliberately minimal - visitors see only offerings,
 * nothing internal, until they're placed.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div data-public-appearance className="min-h-dvh bg-canvas flex flex-col">
      <header className="border-b border-slate-200 bg-card">
        <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
          <Link href="/programs" className="flex items-center gap-2 font-semibold text-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-tile.png" alt="" width={36} height={36} className="rounded-xl" />
            Pathment
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/programs" className="px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100">Programs</Link>
            <Link href="/login" className="px-4 py-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-700 font-medium">Log in</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © Pathment - structured mentorship programs
      </footer>
    </div>
  );
}
