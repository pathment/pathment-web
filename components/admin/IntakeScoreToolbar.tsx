'use client';

import { useRef, useState } from 'react';
import { Download, Upload, Sparkles, Loader2, AlertTriangle, Check, Send, Layers, Users2, XCircle, BadgeCheck, CheckCircle2, CircleHelp } from 'lucide-react';
import { toast } from 'sonner';
import { extractApiErrorMessage } from '@/lib/utils/api-error';
import { applicationApi, type BulkStepResult } from '@/lib/services/intake-api';
import type { Decision } from '@/lib/assessments/decisions';
import { AssignToClansDrawer } from '@/components/admin/AssignToClansDrawer';
import { AiScoringPreflight } from '@/components/admin/AiScoringPreflight';
import { Modal, cancelButton, dangerButton, primaryButton } from '@/components/shared/Modal';
import { BulkApproveLevels } from '@/components/admin/BulkApproveLevels';
import { ExportApplicantsDialog } from '@/components/admin/ExportApplicantsDialog';
import type { ExportPerson } from '@/lib/assessments/applicant-export';

interface InviteResult { invited: { id: string; email?: string; existingAccount?: boolean }[]; skipped: { id: string; email?: string; reason: string }[]; }

interface ImportChange {
  applicationId: string;
  name: string;
  email: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}
interface ImportPreview {
  summary: { totalRows: number; willUpdate: number; unchanged: number; errors: number };
  changes: ImportChange[];
  errors: { line: number; reason: string }[];
}

/**
 * Score tooling for a cohort's applications: export, AI-score selected
 * applicants (batched with progress), and Import an edited sheet (preview →
 * confirm). Kept out of the big page so it stays low-risk and testable.
 */
export function IntakeScoreToolbar({
  cohortId, cohortName, selectedIds, inviteIds, visibleIds, everyone, onDone, levels = [],
}: {
  cohortId: string;
  /** The intake's levels, for "Approve levels". */
  levels?: { key: string; label: string }[];
  cohortName: string;
  selectedIds: string[];
  /** Of the selected, the ones accepted and still to be invited. */
  inviteIds: string[];
  /** The rows currently matching the filters, in the page's order. */
  visibleIds: string[];
  /** The whole intake, for the export window. */
  everyone: ExportPerson[];
  onDone: () => void;
}) {
  const [exporting, setExporting] = useState(false);
  const [aiProgress, setAiProgress] = useState<{ done: number; total: number } | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [pendingCsv, setPendingCsv] = useState<string>('');
  const [applying, setApplying] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Invite flow: confirm gate → batched send with progress → result summary.
  const [confirmInvite, setConfirmInvite] = useState(false);
  const [inviteProgress, setInviteProgress] = useState<{ done: number; total: number } | null>(null);
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);
  // AI scoring always goes through a pre-flight so it's never a black box.
  const [preflight, setPreflight] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [levelProgress, setLevelProgress] = useState<{ done: number; total: number } | null>(null);
  // Bulk reject: confirm gate (with a shared reason) → batched → result summary.
  const [confirmReject, setConfirmReject] = useState(false);
  const [approvingLevels, setApprovingLevels] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectProgress, setRejectProgress] = useState<{ done: number; total: number } | null>(null);
  const [rejectResult, setRejectResult] = useState<{ rejected: { id: string }[]; skipped: { id: string; reason: string }[] } | null>(null);

  // Recommend levels for the selection — batched, resilient, same shape as AI scoring.
  const doRecommendLevels = async () => {
    if (!selectedIds.length) return;
    const CHUNK = 5;
    let done = 0, ok = 0, skipped = 0;
    setLevelProgress({ done: 0, total: selectedIds.length });
    try {
      for (let i = 0; i < selectedIds.length; i += CHUNK) {
        const batch = selectedIds.slice(i, i + CHUNK);
        try {
          const res = await applicationApi.recommendLevels(cohortId, batch) as { data?: { results?: { recommended: boolean }[] } };
          for (const r of (res?.data?.results || [])) r.recommended ? ok++ : skipped++;
        } catch { skipped += batch.length; }
        done += batch.length;
        setLevelProgress({ done, total: selectedIds.length });
      }
      toast.success(`Levels checked for ${ok}${skipped ? ` · ${skipped} skipped` : ''}`);
      onDone();
    } finally { setLevelProgress(null); }
  };

  // AI-score in small batches so a big cohort never times out; resilient + live progress.
  const doAiScore = async (opts: { applyScores: boolean; recommendLevels: boolean } = { applyScores: true, recommendLevels: true }) => {
    if (!selectedIds.length) return;
    // Small: a recording without a transcript is transcribed first, and a request may take 30 seconds.
    const CHUNK = 2;
    let done = 0, graded = 0, skipped = 0, scored = 0, levelled = 0, byHand = 0;
    let firstError = '';
    setAiProgress({ done: 0, total: selectedIds.length });
    try {
      for (let i = 0; i < selectedIds.length; i += CHUNK) {
        const batch = selectedIds.slice(i, i + CHUNK);
        try {
          const res = await applicationApi.aiGrade(cohortId, batch, opts) as { data?: { results?: { graded: boolean; applied?: boolean; applyError?: string; levelChecked?: boolean }[] } };
          for (const r of (res?.data?.results || [])) {
            r.graded ? graded++ : skipped++;
            if (r.applied) scored++;
            if (r.applyError) byHand++;
            if (r.levelChecked) levelled++;
          }
        } catch (e) {
          // Keep WHY. Reporting every failure as "skipped (no submission)" is
          // how a missing AI key read as "these applicants had nothing to
          // score", which sent people looking in the wrong place entirely.
          skipped += batch.length;
          if (!firstError) firstError = extractApiErrorMessage(e, '');
        }
        done += batch.length;
        setAiProgress({ done, total: selectedIds.length });
      }
      if (!graded && firstError) {
        toast.error(firstError);
      } else {
        const bits = [`${graded} reviewed`];
        if (scored) bits.push(`${scored} scored`);
        if (byHand) bits.push(`${byHand} need a person to finish marking`);
        if (levelled) bits.push(`${levelled} level-checked`);
        if (skipped) bits.push(firstError ? `${skipped} failed: ${firstError}` : `${skipped} skipped (no submission)`);
        toast.success(bits.join(' · '));
      }
      onDone();
    } finally {
      setAiProgress(null);
    }
  };

  const onFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) { toast.error('Please choose the exported .csv'); return; }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const csv = String(e.target?.result || '');
      setPendingCsv(csv);
      try {
        const res = await applicationApi.previewScoreImport(cohortId, csv) as { data?: ImportPreview };
        if (res?.data) setPreview(res.data);
      } catch { toast.error('Could not read that sheet'); }
    };
    reader.readAsText(file);
  };

  // Accept or maybe, for everyone selected. Private, so it needs no confirmation.
  const [deciding, setDeciding] = useState<Decision | null>(null);
  const decideAll = async (decision: Decision) => {
    setDeciding(decision);
    const CHUNK = 100;
    let done = 0;
    const skipped: BulkStepResult['skipped'] = [];
    try {
      for (let i = 0; i < selectedIds.length; i += CHUNK) {
        const out = await applicationApi.bulkDecide(cohortId, selectedIds.slice(i, i + CHUNK), decision);
        done += out.done.length;
        skipped.push(...out.skipped);
      }
      if (done) toast.success(`${done} ${decision === 'accepted' ? 'accepted. They are not told until you send the invites.' : 'marked as maybe'}`);
      if (skipped.length) toast.warning(`${skipped.length} not changed: ${skipped[0].reason}`);
    } catch (e) {
      toast.error(extractApiErrorMessage(e, 'Could not save the decisions'));
    } finally { setDeciding(null); onDone(); }
  };

  // Send invites in batches so a big selection can't time out; accumulate results.
  const sendInvites = async () => {
    setConfirmInvite(false);
    const CHUNK = 25;
    const invited: InviteResult['invited'] = [];
    const skipped: InviteResult['skipped'] = [];
    const ids = inviteIds;
    setInviteProgress({ done: 0, total: ids.length });
    try {
      for (let i = 0; i < ids.length; i += CHUNK) {
        const batch = ids.slice(i, i + CHUNK);
        try {
          const out = await applicationApi.bulkInvite(cohortId, batch);
          invited.push(...out.done);
          skipped.push(...out.skipped);
        } catch {
          skipped.push(...batch.map((id) => ({ id, reason: 'request failed' })));
        }
        setInviteProgress({ done: Math.min(i + CHUNK, ids.length), total: ids.length });
      }
      setInviteResult({ invited, skipped });
      onDone();
    } finally {
      setInviteProgress(null);
    }
  };

  // Bulk reject in batches (nobody is emailed; the reason is saved for each).
  const doBulkReject = async () => {
    setConfirmReject(false);
    const CHUNK = 25;
    const reason = rejectReason.trim() || undefined;
    const rejected: { id: string }[] = [];
    const skipped: { id: string; reason: string }[] = [];
    setRejectProgress({ done: 0, total: selectedIds.length });
    try {
      for (let i = 0; i < selectedIds.length; i += CHUNK) {
        const batch = selectedIds.slice(i, i + CHUNK);
        try {
          const res = await applicationApi.bulkReject(cohortId, batch, reason) as { data?: { rejected?: { id: string }[]; skipped?: { id: string; reason: string }[] } };
          rejected.push(...(res?.data?.rejected || []));
          skipped.push(...(res?.data?.skipped || []));
        } catch {
          skipped.push(...batch.map((id) => ({ id, reason: 'request failed' })));
        }
        setRejectProgress({ done: Math.min(i + CHUNK, selectedIds.length), total: selectedIds.length });
      }
      setRejectResult({ rejected, skipped });
      onDone();
    } finally {
      setRejectProgress(null);
    }
  };

  const applyImport = async () => {
    setApplying(true);
    try {
      const res = await applicationApi.applyScoreImport(cohortId, pendingCsv) as { data?: { updated: number; errors: unknown[] } };
      toast.success(`Updated ${res?.data?.updated ?? 0} applicant${(res?.data?.updated ?? 0) === 1 ? '' : 's'}`);
      setPreview(null); setPendingCsv(''); onDone();
    } catch { toast.error('Import failed'); }
    finally { setApplying(false); }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 [&>*]:whitespace-nowrap">
        {selectedIds.length > 0 && (
          <button
            onClick={() => setPreflight(true)}
            disabled={!!aiProgress}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-60"
          >
            {aiProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {aiProgress ? `AI reviewing ${aiProgress.done}/${aiProgress.total}…` : `AI review (${selectedIds.length})`}
          </button>
        )}
        {selectedIds.length > 0 && (
          <button
            onClick={doRecommendLevels}
            disabled={!!levelProgress}
            title="Check each applicant's level against your criteria, using evidence from their own answers"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-60"
          >
            {levelProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
            {levelProgress ? `Checking ${levelProgress.done}/${levelProgress.total}…` : `Check levels (${selectedIds.length})`}
          </button>
        )}
        {selectedIds.length > 0 && levels.length > 0 && (
          <button
            onClick={() => setApprovingLevels(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-100"
          >
            <BadgeCheck className="w-4 h-4" /> Approve levels ({selectedIds.length})
          </button>
        )}
        <button onClick={() => setExporting(true)} disabled={!everyone.length} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700 disabled:opacity-60">
          <Download className="w-4 h-4" /> Export{selectedIds.length || visibleIds.length ? ` (${selectedIds.length || visibleIds.length})` : ''}
        </button>
        <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700">
          <Upload className="w-4 h-4" /> Import scores
        </button>
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); if (fileRef.current) fileRef.current.value = ''; }} />
        {selectedIds.length > 0 ? (
          <button
            onClick={() => setAssignOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Users2 className="w-4 h-4" /> Assign to clans ({selectedIds.length})
          </button>
        ) : (
          /* With nobody selected: the programme's clans, and everyone accepted
             who still has no clan, with a suggested clan each. */
          <button
            onClick={() => setAssignOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700"
          >
            <Users2 className="w-4 h-4" /> Clans &amp; placement
          </button>
        )}
        {selectedIds.length > 0 && ([['accepted', 'Accept', CheckCircle2], ['maybe', 'Maybe', CircleHelp]] as const).map(([decision, label, Icon]) => (
          <button key={decision} onClick={() => void decideAll(decision)} disabled={deciding !== null}
            title={decision === 'accepted' ? 'Nobody is emailed until you send the invites' : 'Keep them for later. Nobody is emailed'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700 disabled:opacity-60">
            {deciding === decision ? <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> : <Icon className="w-4 h-4" />} {label} ({selectedIds.length})
          </button>
        ))}
        {(inviteIds.length > 0 || inviteProgress) && (
          <button
            onClick={() => setConfirmInvite(true)}
            disabled={!!inviteProgress}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {inviteProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {inviteProgress ? `Sending ${inviteProgress.done}/${inviteProgress.total}…` : `Send invites (${inviteIds.length})`}
          </button>
        )}
        {selectedIds.length > 0 && (
          <button
            onClick={() => { setRejectResult(null); setConfirmReject(true); }}
            disabled={!!rejectProgress}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
          >
            {rejectProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
            {rejectProgress ? `Rejecting ${rejectProgress.done}/${rejectProgress.total}…` : `Reject (${selectedIds.length})`}
          </button>
        )}
      </div>

      {exporting && (
        <ExportApplicantsDialog
          cohortId={cohortId}
          cohortName={cohortName}
          everyone={everyone}
          visibleIds={visibleIds}
          selectedIds={selectedIds}
          onScoresSheet={(ids) => applicationApi.exportCsv(cohortId, cohortName, ids)}
          onClose={() => setExporting(false)}
        />
      )}

      {assignOpen && (
        <AssignToClansDrawer
          cohortId={cohortId}
          applicationIds={selectedIds}
          onClose={() => setAssignOpen(false)}
          onDone={() => { setAssignOpen(false); onDone(); }}
        />
      )}

      {preflight && (
        <AiScoringPreflight
          cohortId={cohortId}
          applicationIds={selectedIds}
          onClose={() => setPreflight(false)}
          onRun={(opts) => { setPreflight(false); doAiScore(opts); }}
        />
      )}

      {/* Irreversible action — always confirm, showing exactly how many emails. */}
      {confirmInvite && (
        <Modal
          title={`Send ${inviteIds.length} invite${inviteIds.length === 1 ? '' : 's'}?`}
          onClose={() => setConfirmInvite(false)}
          footer={
            <>
              <button type="button" onClick={() => setConfirmInvite(false)} className={cancelButton}>Cancel</button>
              <button type="button" onClick={sendInvites} className={primaryButton}>
                <Send className="w-4 h-4" /> Send {inviteIds.length} invite{inviteIds.length === 1 ? '' : 's'}
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            Each of them is told they are accepted and emailed a link to join the program. This cannot be undone.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Only accepted applicants who have not been invited yet are included.
          </p>
        </Modal>
      )}

      {/* Bulk reject — confirm with a shared reason. Nobody is emailed. */}
      {approvingLevels && (
        <BulkApproveLevels
          cohortId={cohortId}
          selectedIds={selectedIds}
          levels={levels}
          onClose={() => setApprovingLevels(false)}
          onDone={() => { setApprovingLevels(false); onDone(); }}
        />
      )}

      {confirmReject && (
        <Modal
          title={`Reject ${selectedIds.length} applicant${selectedIds.length === 1 ? '' : 's'}?`}
          onClose={() => setConfirmReject(false)}
          footer={
            <>
              <button type="button" onClick={() => setConfirmReject(false)} className={cancelButton}>Cancel</button>
              <button type="button" onClick={doBulkReject} className={dangerButton}><XCircle className="w-4 h-4" /> Reject {selectedIds.length}</button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            No email is sent, and their page keeps saying they are under review. Anyone already invited, rejected or withdrawn is skipped.
          </p>
          <label htmlFor="bulk-reject-reason" className="mb-1 mt-4 block text-sm font-medium text-slate-700">Reason <span className="font-normal text-slate-400">(saved for each of them, only your team sees this)</span></label>
          <textarea id="bulk-reject-reason" autoFocus value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3}
            placeholder="e.g. The required assessment wasn't submitted before the deadline."
            className="w-full resize-none rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </Modal>
      )}

      {/* Reject result summary. */}
      {rejectResult && (
        <Modal
          title="Rejections saved"
          size="md"
          onClose={() => setRejectResult(null)}
          footer={<button type="button" onClick={() => setRejectResult(null)} className={primaryButton}>Done</button>}
        >
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="text-rose-700 font-medium">{rejectResult.rejected.length} rejected</span>
              {rejectResult.skipped.length > 0 && <span className="text-slate-500">{rejectResult.skipped.length} skipped</span>}
            </div>
            {rejectResult.skipped.length > 0 && (
              <div className="mt-4 space-y-1 text-xs">
                <p className="text-slate-500 mb-1">Skipped:</p>
                {rejectResult.skipped.map((s, i) => <p key={i} className="text-slate-600">{s.id.slice(0, 8)}…: {s.reason}</p>)}
              </div>
            )}
        </Modal>
      )}

      {/* Result summary after sending. */}
      {inviteResult && (
        <Modal
          title="Invites sent"
          size="md"
          onClose={() => setInviteResult(null)}
          footer={<button type="button" onClick={() => setInviteResult(null)} className={primaryButton}>Done</button>}
        >
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="text-emerald-700 font-medium">{inviteResult.invited.length} invited</span>
              {/* Already on Pathment: emailed "you're in, sign in and join" rather than an invitation to create an account. */}
              {inviteResult.invited.some((i) => i.existingAccount) && (
                <span className="text-slate-500">
                  {inviteResult.invited.filter((i) => i.existingAccount).length} already had an account (emailed to sign in)
                </span>
              )}
              {inviteResult.skipped.length > 0 && <span className="text-slate-500">{inviteResult.skipped.length} skipped</span>}
            </div>
            {inviteResult.skipped.length > 0 && (
              <div className="mt-4 space-y-1 text-xs">
                <p className="text-slate-500 mb-1">Skipped:</p>
                {inviteResult.skipped.slice(0, 40).map((s, i) => (
                  <p key={i} className="text-slate-600">{s.email || s.id}: <span className="text-slate-400">{s.reason}</span></p>
                ))}
                {inviteResult.skipped.length > 40 && <p className="text-slate-400">…and {inviteResult.skipped.length - 40} more</p>}
              </div>
            )}
        </Modal>
      )}

      {/* Import preview modal — nothing is written until "Apply". */}
      {preview && (
        <Modal
          title="Review changes before applying"
          size="lg"
          busy={applying}
          onClose={() => setPreview(null)}
          footer={
            <>
              <button type="button" onClick={() => setPreview(null)} disabled={applying} className={cancelButton}>Cancel</button>
              <button type="button" onClick={applyImport} disabled={applying || preview.summary.willUpdate === 0} className={primaryButton}>
                {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Apply {preview.summary.willUpdate} change{preview.summary.willUpdate === 1 ? '' : 's'}
              </button>
            </>
          }
        >
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="text-slate-900 font-medium">{preview.summary.willUpdate} will update</span>
              <span className="text-slate-500">{preview.summary.unchanged} unchanged</span>
              {preview.summary.errors > 0 && <span className="text-rose-600 inline-flex items-center gap-1"><AlertTriangle className="w-4 h-4" /> {preview.summary.errors} error{preview.summary.errors === 1 ? '' : 's'}</span>}
            </div>

            <div className="mt-4 space-y-2">
              {preview.changes.length === 0 && preview.errors.length === 0 && (
                <p className="text-sm text-slate-500">Nothing to change. The sheet matches what's already saved.</p>
              )}
              {preview.changes.map((c) => (
                <div key={c.applicationId} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <p className="font-medium text-slate-900">{c.name} <span className="text-slate-400 font-normal">· {c.email}</span></p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-600">
                    {Object.keys(c.after).map((k) => (
                      <span key={k}>
                        {k}: <span className="text-slate-400 line-through">{String(c.before[k] ?? '—')}</span> → <span className="text-slate-900 font-medium">{String(c.after[k])}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {preview.errors.length > 0 && (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {preview.errors.slice(0, 12).map((e, i) => <p key={i}>Row {e.line}: {e.reason}</p>)}
                  {preview.errors.length > 12 && <p>…and {preview.errors.length - 12} more</p>}
                </div>
              )}
            </div>
        </Modal>
      )}
    </>
  );
}
