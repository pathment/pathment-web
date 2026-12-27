'use client';

import { useEffect, useState } from 'react';
import { ArrowRightLeft, Sparkles } from 'lucide-react';

import { MoveMenteeDrawer } from '@/components/mentor/MoveMenteeDrawer';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { Modal, primaryButton } from '@/components/shared/Modal';
import { mentorApi, type TransferConfig } from '@/lib/services/mentor-api';
import { usePermissions } from '@/lib/hooks/usePermissions';
import { PERMISSIONS } from '@/lib/config/permissions';

/**
 * The release gate and the panel for moving a mentee to another clan, apart
 * from the button. A menu closes when something in it is picked and takes its
 * contents with it, so the caller renders `dialog` outside the menu.
 *
 *   - before the release date → `start` opens a "Coming soon" teaser (mentors
 *     get to anticipate the feature instead of never noticing it), and the
 *     server refuses the write anyway.
 *   - for a week after release → `isNew`, so people spot a capability that
 *     wasn't there yesterday.
 *
 * `available` is false for anyone without `mentee.transfer` (a co-mentor whose
 * lead turned it off), so nobody is offered an action they'd be refused.
 */
export function useMoveMentee({ menteeId, menteeName, onMoved }: {
  menteeId: string;
  menteeName?: string;
  onMoved?: () => void;
}) {
  const { can, loading: permsLoading } = usePermissions();
  const [config, setConfig] = useState<TransferConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [teasing, setTeasing] = useState(false);

  useEffect(() => {
    let alive = true;
    mentorApi.transfers.config()
      .then((r) => { if (alive) setConfig(r.data ?? null); })
      .catch(() => { /* no config → offer nothing rather than a broken action */ });
    return () => { alive = false; };
  }, []);

  // Wait for permissions before deciding — rendering then yanking the action is
  // worse than a beat of nothing.
  const available = !permsLoading && can(PERMISSIONS.MENTEE_TRANSFER) && !!config;
  const start = () => (config?.enabled ? setOpen(true) : setTeasing(true));

  const dialog = available && config ? (
    <>
      {open && config.enabled && (
        <MoveMenteeDrawer
          menteeId={menteeId}
          menteeName={menteeName}
          onClose={() => setOpen(false)}
          onSent={onMoved}
        />
      )}

      {teasing && !config.enabled && (
        <Modal title="Coming soon" onClose={() => setTeasing(false)} footer={<button type="button" onClick={() => setTeasing(false)} className={primaryButton}>Got it</button>}>
            <ComingSoon
              title="Move a mentee to another clan"
              description={`Hand a mentee to the mentor who fits them best. You pick the clan, their lead mentor accepts, and the move happens exactly as an admin move would. Available ${formatRelease(config.releaseAt)}.`}
              icon={<ArrowRightLeft className="h-5 w-5" />}
              features={[
                { icon: <Sparkles className="h-3 w-3 text-brand-500" />, label: 'No admin needed' },
                { icon: <Sparkles className="h-3 w-3 text-brand-500" />, label: 'They accept or decline' },
                { icon: <Sparkles className="h-3 w-3 text-brand-500" />, label: 'Progress moves with them' },
              ]}
            />
        </Modal>
      )}
    </>
  ) : null;

  return { available, isNew: !!config?.isNew, start, dialog };
}

/**
 * MoveMenteeButton — a one-click entry point to "move this mentee to another
 * clan", for tight rows like the clan review card. Same gate as useMoveMentee.
 */
export function MoveMenteeButton({
  menteeId, menteeName, variant = 'button', className = '', onMoved, disabled = false,
}: {
  menteeId: string;
  menteeName?: string;
  /** 'button' = bordered action; 'compact' = inline text; 'icon' = icon-only
   *  (for tight action rows like the cohort-review mentee card). */
  variant?: 'button' | 'compact' | 'icon';
  /** Extra classes so the button matches the action row it sits in. */
  className?: string;
  onMoved?: () => void;
  disabled?: boolean;
}) {
  const { available, isNew, start, dialog } = useMoveMentee({ menteeId, menteeName, onMoved });
  if (!available) return null;

  const label = 'Move to another clan';
  const onClick = () => { if (!disabled) start(); };

  return (
    <>
      {variant === 'icon' ? (
        <button
          onClick={onClick}
          disabled={disabled}
          title={disabled ? 'Completed programs are read-only' : label}
          aria-label={label}
          className={`relative p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 disabled:opacity-50 ${className}`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          {isNew && <NewDot />}
        </button>
      ) : variant === 'compact' ? (
        <button
          onClick={onClick}
          disabled={disabled}
          className={`relative inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-700 disabled:opacity-50 ${className}`}
        >
          <ArrowRightLeft className="w-3.5 h-3.5" /> {label}
          {isNew && <NewDot />}
        </button>
      ) : (
        <button
          onClick={onClick}
          disabled={disabled}
          title={disabled ? 'Completed programs are read-only' : undefined}
          className={`relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-card px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-brand-300 hover:bg-slate-50 hover:text-brand-700 disabled:opacity-50 ${className}`}
        >
          <ArrowRightLeft className="w-4 h-4" /> {label}
          {isNew && <NewBadge />}
        </button>
      )}

      {dialog}
    </>
  );
}

/** "New" for the week after release — enough to notice, not enough to nag. */
export function NewBadge() {
  return (
    <span className="ml-0.5 inline-flex items-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
      New
    </span>
  );
}
function NewDot() {
  return <span className="absolute -right-1.5 -top-1 h-1.5 w-1.5 rounded-full bg-brand-600" aria-label="New feature" />;
}

/** "on 10 Aug" — a date a mentor can hold in their head. */
function formatRelease(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'soon';
  const today = new Date();
  const days = Math.ceil((d.getTime() - today.getTime()) / 86_400_000);
  if (days <= 0) return 'now';
  if (days === 1) return 'tomorrow';
  return `on ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
}
