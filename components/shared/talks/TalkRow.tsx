/* eslint-disable @next/next/no-img-element */
import { Check, Play, Plus, Video } from 'lucide-react';

/** A talk's picture with its length on it. With `onPlay` it is the Play button too. */
export function TalkThumb({ src, mins, title, onPlay, className = 'w-28' }: {
  src?: string | null;
  mins?: number | null;
  title: string;
  onPlay?: () => void;
  className?: string;
}) {
  const box = `group/thumb relative block aspect-video shrink-0 overflow-hidden rounded-lg bg-muted ${className}`;
  const inside = (
    <>
      {src
        ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
        : <span className="flex h-full items-center justify-center text-muted-foreground"><Video className="h-5 w-5" /></span>}
      {onPlay && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors group-hover/thumb:bg-black/35">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-black shadow">
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </span>
        </span>
      )}
      {mins ? <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-px text-[11px] font-medium tabular-nums text-white">{mins}m</span> : null}
    </>
  );
  if (!onPlay) return <span className={box}>{inside}</span>;
  return <button type="button" onClick={onPlay} aria-label={`Play ${title}`} className={box}>{inside}</button>;
}

export interface TalkRowProps {
  title: string;
  detail: string;
  thumbnailUrl: string | null;
  mins?: number | null;
  /** Shown at the end of the row, such as "In library". */
  note?: string;
  /** Set when rows can be chosen: shows a tick or a plus at the end. */
  selected?: boolean;
  disabled?: boolean;
  onPick: () => void;
  /** Play it before choosing it. */
  onPreview?: () => void;
}

/** One talk, video or series in a list to pick from. */
export function TalkRow({ title, detail, thumbnailUrl, mins, note, selected, disabled, onPick, onPreview }: TalkRowProps) {
  return (
    <li className={`flex items-center gap-3 rounded-xl p-2 transition-colors ${selected ? 'bg-brand-50 dark:bg-brand-500/15' : 'hover:bg-muted'}`}>
      <TalkThumb src={thumbnailUrl} mins={mins} title={title} onPlay={onPreview} />
      <button
        type="button"
        disabled={disabled}
        aria-pressed={selected}
        onClick={onPick}
        className="flex min-w-0 flex-1 items-center gap-3 self-stretch text-left disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground">{title}</span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{detail}</span>
        </span>
        {note && <span className="shrink-0 text-xs font-medium text-emerald-600">{note}</span>}
        {selected !== undefined && (
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-border bg-card text-muted-foreground'}`}>
            {selected ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          </span>
        )}
      </button>
    </li>
  );
}
