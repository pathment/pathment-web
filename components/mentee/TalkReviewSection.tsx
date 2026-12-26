'use client';

import { useState } from 'react';
import { Check, ExternalLink, Info, Loader2, Play, Star } from 'lucide-react';
import { toast } from 'sonner';
import { VideoPlayerModal } from '@/components/shared/VideoPlayerModal';
import { PlaylistPlayer } from '@/components/shared/talks/PlaylistPlayer';
import { TalkThumb } from '@/components/shared/talks/TalkRow';
import type { TalkWatchProgress } from '@/components/shared/talks/WatchProgress';
import { menteeApi } from '@/lib/services/mentee-api';
import { talksApi } from '@/lib/services/talks-api';
import { qk, useApiQuery } from '@/lib/query';
import { extractApiErrorMessage } from '@/lib/utils/api-error';
import { toExternalHref } from '@/lib/utils/url';
import { isMeasured, isOpen, watchNote, type TalkTask } from '@/lib/tasks/talk-work';

export interface AssignedTalk {
  id: string;
  title: string;
  speaker?: string | null;
  description?: string | null;
  url: string;
  thumbnailUrl?: string | null;
  durationMins?: number | null;
}

/** The talks of a task: play them, and see how much of each is watched. */
export function TalkReviewSection({ task, keepsProgress = true, readOnly = false }: {
  task: Omit<TalkTask, 'talks'> & { id: string; talks?: AssignedTalk[] | null };
  /** False for a selection round's work, which has no progress to read. */
  keepsProgress?: boolean;
  readOnly?: boolean;
}) {
  const talks = task.talks ?? [];
  const { data: watch } = useApiQuery<TalkWatchProgress[]>({
    queryKey: qk.mentee.taskWatch(task.id),
    queryFn: async () => (await menteeApi.getTaskProgress(task.id)).data.watch ?? [],
    enabled: keepsProgress && talks.some(isMeasured),
  });
  const [playing, setPlaying] = useState<number | null>(null);
  if (!talks.length) return null;

  const progressOf = (id: string) => watch?.find((w) => w.talkId === id);
  const isWatched = (talk: AssignedTalk) => Boolean(progressOf(talk.id)?.done);
  const watchedCount = talks.filter(isWatched).length;
  const next = talks.findIndex((t) => !isWatched(t));
  const open = isOpen(task, readOnly);
  const note = watchNote(task, readOnly);
  const name = talks.length > 1 ? 'Talks' : 'Talk';
  const heading = open ? `${name} to watch` : name;

  return (
    <section aria-label={heading} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">{heading}</h2>
        {talks.length > 1 && watchedCount > 0 && <span className="text-sm text-muted-foreground">{watchedCount} of {talks.length} watched</span>}
      </div>
      {note && (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden /> {note}
        </p>
      )}
      <ul className="divide-y divide-border">
        {talks.map((talk, i) => (
          <AssignedTalkRow key={talk.id} talk={talk} progress={progressOf(talk.id)} isNext={open && i === next} onPlay={() => setPlaying(i)} />
        ))}
      </ul>

      {playing !== null && (talks.length > 1 ? (
        <PlaylistPlayer
          playlist={{ title: 'Talks in this task', talks: talks.map((t) => ({ ...t, watched: isWatched(t) })) }}
          startAt={playing}
          onClose={() => setPlaying(null)}
        />
      ) : (
        <VideoPlayerModal open onClose={() => setPlaying(null)} title={talks[0].title} speaker={talks[0].speaker} url={talks[0].url} talkId={talks[0].id} />
      ))}
    </section>
  );
}

function AssignedTalkRow({ talk, progress, isNext, onPlay }: {
  talk: AssignedTalk;
  progress?: TalkWatchProgress;
  /** The one to watch now: its button is the filled one. */
  isNext: boolean;
  onPlay: () => void;
}) {
  const done = Boolean(progress?.done);
  const measured = isMeasured(talk);

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:gap-4">
      <TalkThumb src={talk.thumbnailUrl} mins={talk.durationMins} title={talk.title} onPlay={onPlay} className="w-full self-start sm:w-52" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <h3 className="font-semibold leading-snug text-foreground">{talk.title}</h3>
          {talk.speaker && <p className="mt-0.5 text-sm text-muted-foreground">{talk.speaker}</p>}
          {talk.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{talk.description}</p>}
        </div>

        {progress && !done && (
          <div className="flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${progress.percent}%` }} />
            </div>
            {progress.watchedMins} of {progress.totalMins} min
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={onPlay}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${isNext
              ? 'bg-brand-600 text-white hover:bg-brand-700'
              : 'border border-border text-foreground hover:bg-muted'}`}
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden /> {done ? 'Watch again' : progress?.watchedMins ? 'Continue' : 'Watch'}
          </button>
          {done && <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600"><Check className="h-4 w-4" aria-hidden /> Watched</span>}
          {/* Time spent on SafeStream's own site is not counted, so its talks are only played here. */}
          {!measured && (
            <a href={toExternalHref(talk.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              Open original <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          )}
          {(done || !measured) && <RateTalk talkId={talk.id} />}
        </div>
      </div>
    </li>
  );
}

/** Asked for once it is watched, and out of the way until then. */
function RateTalk({ talkId }: { talkId: string }) {
  const [asking, setAsking] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await talksApi.addReview(talkId, { rating, feedback: feedback.trim() || undefined });
      setSaved(true);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not save your rating'));
    } finally {
      setSaving(false);
    }
  };

  if (saved) return <span role="status" className="text-sm text-muted-foreground">Thanks. You gave it {rating} of 5.</span>;
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
        <Star className="h-4 w-4" aria-hidden /> Rate this talk
      </button>
    );
  }
  return (
    <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-muted p-2.5">
      <div className="flex" role="group" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button key={star} type="button" aria-label={`${star} of 5`} aria-pressed={rating === star} onMouseEnter={() => setHover(star)} onClick={() => setRating(star)} className="p-1">
            <Star className={`h-5 w-5 ${star <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'}`} />
          </button>
        ))}
      </div>
      <input
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        aria-label="Your main takeaway"
        placeholder="Your main takeaway (optional)"
        className="min-w-40 flex-1 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      <button type="button" disabled={saving || !rating} onClick={save} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save
      </button>
    </div>
  );
}
