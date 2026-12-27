'use client';

import { CheckCircle2, AlertTriangle, History } from 'lucide-react';
import { fromPreviousClan, standingLabel, type CourseStanding } from '@/lib/courses/standing';
import { Modal, cancelButton, primaryButton } from '@/components/shared/Modal';
import { Avatar } from '@/components/shared/Avatar';

interface Row {
  id: string;
  name: string;
  avatarUrl?: string | null;
  standing: CourseStanding;
}

interface Props {
  courseTitle: string;
  /** Already finished, and can be given again on purpose. */
  repeat: Row[];
  /** Cannot be given it: a live task here, or another organization's Edorax seat. */
  blocked: Row[];
  /** How many of the chosen mentees are fine to assign as normal. */
  clearCount: number;
  busy?: boolean;
  onAssignAgain: () => void;
  onSkip: () => void;
  onCancel: () => void;
}

/**
 * Asked before a course goes to someone who already has it. A finished course
 * is never given again silently: the assigner sees who, where and when, and
 * either skips them or assigns it again on purpose (the task then completes
 * from the finished record). Someone who still has it open here, or holds it
 * through another organization on Edorax, cannot be given it again and is
 * always skipped.
 */
export function CourseRepeatDialog({ courseTitle, repeat, blocked, clearCount, busy, onAssignAgain, onSkip, onCancel }: Props) {
  const total = repeat.length + blocked.length;
  const finished = repeat.filter((r) => !fromPreviousClan(r.standing));
  const moved = repeat.filter((r) => fromPreviousClan(r.standing));
  const others = clearCount;
  const rowOf = (r: Row, Icon: typeof CheckCircle2, cls: string) => (
    <li key={r.id} className="flex items-center gap-2 px-2 py-1.5 text-sm">
      <Avatar name={r.name} src={r.avatarUrl ?? null} size="sm" className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-slate-800">{r.name}</span>
        <span className="flex items-center gap-1 truncate text-xs text-slate-500">
          <Icon className={`h-3.5 w-3.5 shrink-0 ${cls}`} aria-hidden />{standingLabel(r.standing)?.label}
        </span>
      </span>
    </li>
  );

  return (
    <Modal
      title={total === 1 ? 'This mentee already has this course' : `${total} mentees already have this course`}
      subtitle={courseTitle}
      onClose={onCancel}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onCancel} disabled={busy} className={cancelButton}>Cancel</button>
          {others > 0 && (
            <button autoFocus={!repeat.length} type="button" onClick={onSkip} disabled={busy}
              className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50">
              Skip them, assign {others} other{others === 1 ? '' : 's'}
            </button>
          )}
          {repeat.length > 0 && (
            <button autoFocus type="button" onClick={onAssignAgain} disabled={busy} className={primaryButton}>
              {finished.length ? 'Assign again anyway' : 'Assign in this clan'}
            </button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {moved.length > 0 && (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Already assigned in another clan</p>
            <ul className="mt-1 rounded-lg border border-border">{moved.map((r) => rowOf(r, History, 'text-amber-600'))}</ul>
            <p className="mt-1.5 text-xs text-slate-500">
              Assigning it here gives them a task in this clan on the same Edorax course, so they carry on from where they are rather than starting again. The other clan&apos;s task stays with that clan&apos;s mentor.
            </p>
          </div>
        )}
        {finished.length > 0 && (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Already completed</p>
            <ul className="mt-1 rounded-lg border border-border">{finished.map((r) => rowOf(r, CheckCircle2, 'text-emerald-600'))}</ul>
            <p className="mt-1.5 text-xs text-slate-500">
              Assigning it again gives them a task that completes straight away from their finished course on Edorax.
            </p>
          </div>
        )}
        {blocked.length > 0 && (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Can&apos;t be assigned again</p>
            <ul className="mt-1 rounded-lg border border-border">{blocked.map((r) => rowOf(r, AlertTriangle, 'text-amber-600'))}</ul>
            <p className="mt-1.5 text-xs text-slate-500">
              They still have it open here, or hold it through another organization on Edorax. They&apos;ll be skipped.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
