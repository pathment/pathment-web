/**
 * Reading an applicant's decision and checks for the table, the card and the
 * review screen, so the three can never disagree.
 */
export type CheatingResult = 'clear' | 'suspected' | null;
export type Proctoring = 'full' | 'partly' | 'none' | null;
export type Decision = 'accepted' | 'maybe' | 'undecided';

/** Accepted by the team, and the invitation still has to be sent. */
export const awaitingInvite = (a: { status: string; stage?: string }) => a.status === 'accepted' && a.stage === 'accepted';

export const PROCTORING_LABEL: Record<Exclude<Proctoring, null>, string> = {
  full: 'Camera and screen recorded',
  partly: 'Only camera or screen recorded',
  none: 'Nothing recorded',
};
export const CHEATING_LABEL: Record<'clear' | 'suspected' | 'unchecked', string> = {
  clear: 'No cheating',
  suspected: 'Cheating suspected',
  unchecked: 'Not checked',
};

export type CheatingFilter = 'all' | 'clear' | 'suspected' | 'unchecked';
export type ProctoringFilter = 'all' | 'full' | 'partly' | 'none';

/** Only people who handed in a paper can be "not checked": there is nothing to check before that. */
export function matchesCheating(filter: CheatingFilter, result: CheatingResult | undefined, submitted: boolean) {
  if (filter === 'all') return true;
  return filter === 'unchecked' ? submitted && !result : result === filter;
}

/**
 * The best `n` scores. Everybody level with the last place is kept, so a tie is
 * never cut by the order of the list; people without a score are left out.
 */
export function topScores<T extends { assessmentScore?: number | string | null }>(rows: T[], n: number | null): T[] {
  if (!n || n < 1) return rows;
  const scored = rows.filter((r) => r.assessmentScore != null);
  const scores = scored.map((r) => Number(r.assessmentScore)).sort((a, b) => b - a);
  if (scores.length <= n) return scored;
  return scored.filter((r) => Number(r.assessmentScore) >= scores[n - 1]);
}
