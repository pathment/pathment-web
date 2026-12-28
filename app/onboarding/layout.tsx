import '@/styles/mentor-appearance.css';
import type { ReactNode } from 'react';

/** Setting up a profile looks like the portal it leads into. */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return <div data-mentee-appearance>{children}</div>;
}
