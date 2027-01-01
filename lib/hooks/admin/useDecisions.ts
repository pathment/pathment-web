'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useConfirm } from '@/lib/context/ConfirmContext';
import type { CheatingResult, Decision } from '@/lib/assessments/decisions';
import { applicationApi } from '@/lib/services/intake-api';
import { extractApiErrorMessage } from '@/lib/utils/api-error';

export interface DecisionPerson { id: string; name: string; email: string; cheatingCheck?: CheatingResult }

const SAID: Record<Decision, string> = {
  accepted: 'Accepted. They are not told until you send the invite.',
  maybe: 'Marked as maybe',
  undecided: 'Back to waiting for a decision',
};

/** Deciding about one applicant (private) and inviting them (emails them). */
export function useDecisions(onChanged: () => Promise<void> | void) {
  const confirm = useConfirm();
  const [busy, setBusy] = useState<Decision | 'invite' | null>(null);

  const run = async (kind: NonNullable<typeof busy>, call: () => Promise<unknown>, done: string, failed: string) => {
    setBusy(kind);
    try { await call(); toast.success(done); await onChanged(); } catch (e) { toast.error(extractApiErrorMessage(e, failed)); } finally { setBusy(null); }
  };

  const decide = async (person: DecisionPerson, decision: Decision) => {
    if (decision === 'accepted' && person.cheatingCheck === 'suspected') {
      const ok = await confirm({ title: `Accept ${person.name}?`, description: 'Cheating is suspected on their assessment.', confirmLabel: 'Accept anyway' });
      if (!ok) return;
    }
    await run(decision, () => applicationApi.decide(person.id, decision), SAID[decision], 'Could not save the decision');
  };

  const invite = async (person: DecisionPerson) => {
    const ok = await confirm({ title: `Send ${person.name} the invite?`, description: `They are told they are accepted and emailed an invitation to join, at ${person.email}. This cannot be undone.`, confirmLabel: 'Send invite' });
    if (ok) await run('invite', () => applicationApi.invite(person.id), 'Invite sent', 'Could not send the invite');
  };

  return { busy, decide, invite };
}
