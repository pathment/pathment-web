import { awaitingInvite } from './decisions';
import { hasSubmitted, needsScore, type CountedApplicant } from './intake-counts';

export type RowAction = 'mark' | 'review' | 'view' | 'send' | 'profile' | 'progress' | 'full_screen' | 'accept' | 'maybe' | 'undecide' | 'invite' | 'reject' | 'remove';

export interface ActionApplicant extends CountedApplicant { assessmentInvitedAt?: string | null }

/**
 * What can be done with one applicant from the table: the next step as the
 * button, everything else in the menu (`change` is what alters where they stand).
 * The same rules as the applicant card, which offers all of these too.
 */
export function rowActions(a: ActionApplicant): { main: RowAction; look: RowAction[]; change: RowAction[] } {
  if (a.status === 'removed' || a.status === 'withdrawn') return { main: 'view', look: [], change: a.status === 'withdrawn' ? ['remove'] : [] };
  // Accepted, and they still have to be told.
  if (awaitingInvite(a)) return { main: 'invite', look: hasSubmitted(a) ? ['profile', 'progress', 'full_screen'] : ['progress'], change: ['maybe', 'undecide', 'reject', 'remove'] };
  const undo: RowAction[] = a.status === 'rejected' ? ['undecide'] : [];
  const choose: RowAction[] = a.status === 'waitlisted' ? ['accept', 'undecide'] : ['accept', 'maybe'];
  const decided = a.status === 'accepted' || a.status === 'rejected';
  if (hasSubmitted(a)) {
    const toMark = needsScore(a);
    return {
      main: toMark && !decided ? 'mark' : 'review',
      look: ['profile', 'progress', 'full_screen'],
      // Nobody is accepted before their paper is read.
      change: decided ? [...undo, 'remove'] : toMark ? ['reject', 'remove'] : [...choose, 'reject', 'remove'],
    };
  }
  if (decided) return { main: 'view', look: ['progress'], change: [...undo, 'remove'] };
  return a.assessmentInvitedAt
    ? { main: 'view', look: ['progress'], change: ['send', ...choose, 'reject', 'remove'] }
    : { main: 'send', look: ['profile', 'progress'], change: [...choose, 'reject', 'remove'] };
}
