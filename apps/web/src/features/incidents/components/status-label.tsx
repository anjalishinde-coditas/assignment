import { type IncidentStatus } from '@incident/shared';
import { cn } from '@incident/ui';
import { STATUS_LABEL } from '../labels';

const DOT: Record<IncidentStatus, string> = {
  triage: 'bg-muted-foreground',
  investigating: 'bg-amber-600',
  mitigated: 'bg-primary',
  resolved: 'bg-green-600',
  postmortem: 'bg-green-600',
  closed: 'bg-muted-foreground',
};

/** Status with a coloured dot; the word carries the meaning, not the colour. */
export function StatusLabel({ status }: { status: IncidentStatus }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className={cn('size-2 rounded-full', DOT[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}
