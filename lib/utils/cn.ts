import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Without this, twMerge reads our named sizes as text colours and drops them
// (or the real colour) when both are present. Names match styles/typography.css.
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ['2xs', 'lead', 'card-title', 'title', 'section', 'hero'] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
