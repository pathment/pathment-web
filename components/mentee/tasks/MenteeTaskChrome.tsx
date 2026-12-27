'use client';

import type { LucideIcon } from 'lucide-react';
import { CheckCircle2, Clock } from 'lucide-react';
import { TabBar } from '@/components/admin/ui';
import { LearningStat } from '@/components/mentee/LearningStat';
import { Kiko, type KikoMood } from '@/components/shared/Kiko';

/**
 * The furniture above a learner's work list: the counts, and the
 * Active/Completed switch.
 *
 * Shared for the same reason the row is - a selection round and a clan are the
 * same screen to the person using them - and kept deliberately dumb. Each
 * caller owns its own counting, because "completed" means a mentor signed it
 * off in a clan and a reviewer approved it in a round, and those are not the
 * same question even though they land in the same box.
 */
export interface MenteeTaskStat {
  key: string;
  label: string;
  value: number;
  icon: LucideIcon;
  hint: string;
}

/**
 * What is waiting where, inside the active list. Finished and open totals are on
 * the switch below, so they are not repeated here. A phone skips the tiles, or
 * they fill the screen before the first task: its counts are in the filter.
 */
export function MenteeTaskStats({
  stats, loading, onPick,
}: {
  stats: MenteeTaskStat[];
  loading?: boolean;
  onPick?: (key: string) => void;
}) {
  return (
    <div className="hidden sm:grid sm:grid-cols-3 gap-4">
      {stats.map((stat, i) => {
        const card = (
          <LearningStat
            compact
            label={stat.label}
            value={loading ? '—' : stat.value}
            icon={stat.icon}
            tone={(i % 4) as 0 | 1 | 2 | 3}
            hint={stat.hint}
          />
        );
        return onPick ? (
          <button
            key={stat.key}
            type="button"
            className="text-left rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onPick(stat.key)}
          >
            {card}
          </button>
        ) : (
          <div key={stat.key}>{card}</div>
        );
      })}
    </div>
  );
}

export function MenteeTaskViewToggle({
  view, onChange, activeCount, completedCount, loading, completedLabel = 'Completed',
}: {
  view: 'active' | 'completed';
  onChange: (view: 'active' | 'completed') => void;
  activeCount: number;
  completedCount: number;
  loading?: boolean;
  /** A round approves work rather than completing it. */
  completedLabel?: string;
}) {
  return (
    <TabBar
      tabs={[
        { id: 'active', label: 'Active', icon: Clock, count: loading ? undefined : activeCount },
        { id: 'completed', label: completedLabel, icon: CheckCircle2, count: loading ? undefined : completedCount },
      ]}
      activeTab={view}
      onChange={(id) => onChange(id as 'active' | 'completed')}
    />
  );
}

export function MenteeTaskEmpty({
  view, title, hint, mood,
}: {
  view: 'active' | 'completed';
  title: string;
  hint: string;
  /** Defaults: a cheer when nothing is left open, a ponder when nothing is approved yet. */
  mood?: KikoMood;
}) {
  return (
    <div className="text-center py-12">
      <Kiko mood={mood ?? (view === 'completed' ? 'thinking' : 'celebrate')} size={88} animated className="mx-auto mb-2" />
      <p className="text-slate-600 mb-2">{title}</p>
      <p className="text-slate-500 text-sm">{hint}</p>
    </div>
  );
}
