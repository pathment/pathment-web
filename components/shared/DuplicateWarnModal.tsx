'use client';

import { Modal, cancelButton, primaryButton } from '@/components/shared/Modal';

interface DuplicateRecipient {
  id: string;
  name: string;
  email: string;
  tier: string;
}

interface DuplicateWarnModalProps {
  isOpen: boolean;
  duplicates: DuplicateRecipient[];
  onCancel: () => void;
  onIssueAnyway: () => void;
  onSkipDuplicates: () => void;
}

export default function DuplicateWarnModal({
  isOpen,
  duplicates,
  onCancel,
  onIssueAnyway,
  onSkipDuplicates
}: DuplicateWarnModalProps) {
  if (!isOpen) return null;

  return (
    <Modal
      title="Some already have this certificate"
      onClose={onCancel}
      size="md"
      footer={
        <>
          <button type="button" onClick={onCancel} className={cancelButton}>Cancel</button>
          <button type="button" onClick={onIssueAnyway} className={cancelButton}>Issue to everyone</button>
          <button type="button" onClick={onSkipDuplicates} className={primaryButton}>Skip them and issue</button>
        </>
      }
    >
      <p className="text-sm text-slate-600">
        {duplicates.length === 1 ? 'This person has' : `These ${duplicates.length} people have`} already been given a certificate of the <strong>same type</strong>. Skip them and issue to the rest, or issue another to everyone you picked.
      </p>
      <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
        {duplicates.map((dup) => (
          <li key={dup.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-slate-900">{dup.name}</span>
              <span className="block truncate text-xs text-slate-500">{dup.email}</span>
            </span>
            <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Has {dup.tier}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
