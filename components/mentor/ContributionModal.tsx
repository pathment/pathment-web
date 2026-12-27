'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Trophy } from 'lucide-react';
import { Modal, cancelButton, primaryButton } from '@/components/shared/Modal';
import { mentorApi } from '@/lib/services/mentor-api';

export interface ScoreRow { menteeId: string; name: string; talkSeconds: number; proposed: boolean; alreadyAwarded: boolean }

// Talk time: seconds under a minute, minutes above.
const fmtTalk = (s: number) => (s < 60 ? `${s}s` : `${Math.round(s / 60)}m`);

/**
 * Post-call contribution scoring. Lives outside ReviewMeetingPanel because the
 * call — and therefore ending it — now outlives the review page: the mentor can
 * hit "End & score" from the floating call on any screen, and this has to be
 * able to open there. Rendered by CallProvider.
 */
export function ContributionModal({ proposed, sessionId, onClose, onDone }: {
  proposed: ScoreRow[];
  sessionId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  // Pre-check the speakers; the mentor can add anyone else who contributed.
  const [picked, setPicked] = useState<Set<string>>(new Set(proposed.filter((p) => p.proposed && !p.alreadyAwarded).map((p) => p.menteeId)));
  const [sendAbsentEmails, setSendAbsentEmails] = useState(true);
  const [busy, setBusy] = useState(false);

  const award = async () => {
    setBusy(true);
    try {
      const res = await mentorApi.finalizeReviewContribution(sessionId, [...picked], sendAbsentEmails) as { data?: { awarded: number } };
      toast.success(`Awarded a contribution point to ${res?.data?.awarded ?? 0} mentee(s)`);
      onDone();
    } catch { toast.error('Could not award points'); }
    finally { setBusy(false); }
  };

  const skip = async () => {
    setBusy(true);
    try {
      await mentorApi.finalizeReviewContribution(sessionId, [], sendAbsentEmails);
      onDone();
    } catch { toast.error('Could not complete review'); }
    finally { setBusy(false); }
  };

  return (
    <Modal
      title="Contribution points"
      subtitle="Award a point to whoever contributed. Speakers are already ticked. Tick anyone who helped in chat too."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={skip} disabled={busy} className={cancelButton}>Skip</button>
          <button type="button" onClick={award} disabled={busy || picked.size === 0} className={primaryButton}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trophy className="w-4 h-4" />} Award {picked.size}
          </button>
        </>
      }
    >
        <div className="space-y-1">
          {proposed.length === 0 && <p className="text-sm text-slate-400">Nobody attended this session.</p>}
          {proposed.map((p) => (
            <label key={p.menteeId} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${p.alreadyAwarded ? 'opacity-50' : 'hover:bg-slate-50 cursor-pointer'}`}>
              <input
                type="checkbox"
                disabled={p.alreadyAwarded}
                checked={p.alreadyAwarded || picked.has(p.menteeId)}
                onChange={(e) => setPicked((s) => { const n = new Set(s); if (e.target.checked) n.add(p.menteeId); else n.delete(p.menteeId); return n; })}
              />
              <span className="text-sm text-slate-700 flex-1">{p.name}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {p.alreadyAwarded ? 'already awarded' : p.talkSeconds > 0 ? `spoke ${fmtTalk(p.talkSeconds)}` : 'no speaking time'}
              </span>
            </label>
          ))}
        </div>
        <div className="mt-4 border-t border-slate-100 pt-3">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={sendAbsentEmails}
              onChange={(e) => setSendAbsentEmails(e.target.checked)}
              className="mt-0.5 rounded text-brand-600 focus:ring-brand-500"
            />
            <span className="text-xs text-slate-600">Send &quot;We missed you at today&apos;s review&quot; email to absent mentees</span>
          </label>
        </div>
    </Modal>
  );
}
