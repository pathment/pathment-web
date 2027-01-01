'use client';

import { CheckCircle2, CircleHelp, Loader2, Send, Undo2, XCircle } from 'lucide-react';
import { useDecisions, type DecisionPerson } from '@/lib/hooks/admin/useDecisions';

const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500';
const quiet = `${base} border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-white/5`;

/** Reject, maybe or accept; once accepted, send the invite. Only inviting emails anybody. */
export function DecisionButtons({ person, status, awaitingInvite, disabled, onReject, onChanged }: {
  person: DecisionPerson;
  status: string;
  /** Accepted, and the invitation still has to be sent. */
  awaitingInvite: boolean;
  disabled?: boolean;
  onReject: () => void;
  onChanged: () => Promise<void> | void;
}) {
  const { busy, decide, invite } = useDecisions(onChanged);
  const off = disabled || busy !== null;
  const icon = (kind: typeof busy, Icon: typeof Send, filled = false) => (busy === kind
    ? <Loader2 className={`h-4 w-4 animate-spin ${filled ? 'text-white' : 'text-brand-600'}`} /> : <Icon className="h-4 w-4" />);
  const undo = <button type="button" disabled={off} onClick={() => void decide(person, 'undecided')} className={quiet}>{icon('undecided', Undo2)}Undo decision</button>;

  if (status === 'accepted' && !awaitingInvite) return null;
  if (status === 'rejected') return undo;
  return (
    <>
      {(status === 'accepted' || status === 'waitlisted') && undo}
      <button type="button" disabled={off} onClick={onReject} className={`${base} border border-rose-200 text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-500/10`}><XCircle className="h-4 w-4" />Reject</button>
      {status !== 'waitlisted' && <button type="button" disabled={off} onClick={() => void decide(person, 'maybe')} className={quiet}>{icon('maybe', CircleHelp)}Maybe</button>}
      {awaitingInvite
        ? <button type="button" disabled={off} onClick={() => void invite(person)} className={`${base} bg-brand-600 text-white hover:bg-brand-700`}>{icon('invite', Send, true)}Send invite</button>
        : <button type="button" disabled={off} onClick={() => void decide(person, 'accepted')} className={`${base} border border-brand-600 text-brand-700 hover:bg-brand-50 dark:hover:bg-brand-500/10`}>{icon('accepted', CheckCircle2)}Accept</button>}
    </>
  );
}
