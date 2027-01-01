'use client';

import { ErrorView } from '@/components/shared/ErrorView';

const missing = Object.assign(new Error('Page not found'), { status: 404 });

/** Replaces the framework's own 404, which ignores our fonts and colours. */
export default function NotFound() {
  return <ErrorView error={missing} home="/" />;
}
