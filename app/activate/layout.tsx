import '@/styles/public-appearance.css';
import type { ReactNode } from 'react';

/** The first page a workspace owner sees, so it looks like sign-in and sign-up. */
export default function ActivateLayout({ children }: { children: ReactNode }) {
  return <div data-public-appearance>{children}</div>;
}
