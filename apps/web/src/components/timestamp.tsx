import { useNow } from '@/hooks/use-now';
import { formatLocal, formatRelative, formatTime, formatUtc } from '@/lib/format';

interface TimestampProps {
  iso: string;
  /** time: "10:28", relative: "in 8 minutes", full: date and time. */
  format?: 'time' | 'relative' | 'full';
  className?: string;
}

/** Every time in the app: local time on screen, UTC on hover (NFR-12). */
export function Timestamp({ iso, format = 'full', className }: TimestampProps) {
  const now = useNow();
  const text =
    format === 'time'
      ? formatTime(iso)
      : format === 'relative'
        ? formatRelative(iso, now)
        : formatLocal(iso);
  return (
    <time dateTime={iso} title={formatUtc(iso)} className={className}>
      {text}
    </time>
  );
}
