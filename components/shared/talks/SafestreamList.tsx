import { Loader2 } from 'lucide-react';
import { TalkRow, type TalkRowProps } from '@/components/shared/talks/TalkRow';

export type SafestreamRow = Omit<TalkRowProps, 'onPick' | 'onPreview'> & { url: string };

/** What SafeStream found, as rows to pick from. */
export function SafestreamList({ rows, loading, error, empty, disabled, onPick, onPreview }: {
  rows: SafestreamRow[];
  loading: boolean;
  error: string | null;
  empty: string;
  disabled?: boolean;
  onPick: (url: string) => void;
  onPreview?: (row: SafestreamRow) => void;
}) {
  if (loading) {
    return <div className="flex justify-center py-6" role="status"><Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-label="Searching SafeStream" /></div>;
  }
  if (error || !rows.length) {
    return <p role={error ? 'alert' : undefined} className="py-6 text-center text-sm text-muted-foreground">{error || empty}</p>;
  }
  return (
    <ul className="space-y-1">
      {rows.map((row) => (
        <TalkRow
          key={row.url}
          {...row}
          disabled={disabled || row.disabled}
          onPick={() => onPick(row.url)}
          onPreview={onPreview && (() => onPreview(row))}
        />
      ))}
    </ul>
  );
}
