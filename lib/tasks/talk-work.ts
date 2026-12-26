import { extractSafestreamId } from '@/lib/utils/video';

export interface TalkTask {
  status: string;
  type?: string;
  roadmapTask?: { type?: string } | null;
  talks?: { url: string }[] | null;
  selfAssigned?: boolean;
  currentSubmissionVersion?: number;
}

/** Only SafeStream's player reports what was really played. */
export const isMeasured = (talk: { url: string }) => Boolean(extractSafestreamId(talk.url));

/** The work is still the mentee's to do. */
export const isOpen = (task: TalkTask, readOnly = false) =>
  !readOnly && ['not_started', 'assigned', 'in_progress', 'revision_needed'].includes(task.status);

/**
 * Watching every talk finishes the task. Matches `talkWatchService._handIn`: a talk
 * task that was never handed in before, with every talk measured.
 */
export function finishesByWatching(task: TalkTask, readOnly = false) {
  const talks = task.talks ?? [];
  return isOpen(task, readOnly)
    && (task.roadmapTask?.type || task.type) === 'talk'
    && task.status !== 'revision_needed'
    && !task.currentSubmissionVersion
    && talks.length > 0
    && talks.every(isMeasured);
}

/** What happens to the time they watch, in words. Null when there is nothing to say. */
export function watchNote(task: TalkTask, readOnly = false): string | null {
  const talks = task.talks ?? [];
  if (!isOpen(task, readOnly) || !talks.some(isMeasured)) return null;
  const saved = 'Your watch time is saved as you go.';
  if (!finishesByWatching(task, readOnly)) return `${saved} ${task.selfAssigned ? 'Mark it as watched' : 'Submit your work'} when you are done.`;
  if (task.selfAssigned) return `${saved} This is ticked off when you finish.`;
  return `${saved} When you finish ${talks.length > 1 ? 'every talk' : 'the talk'}, this goes to your mentor by itself.`;
}
