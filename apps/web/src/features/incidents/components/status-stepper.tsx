import { INCIDENT_STATUSES, type IncidentStatus } from '@incident/shared';
import { cn } from '@incident/ui';
import { STATUS_LABEL } from '../labels';

/** The 6 states as a progress bar; the current one is marked for screen readers. */
export function StatusStepper({ status }: { status: IncidentStatus }) {
  const current = INCIDENT_STATUSES.indexOf(status);
  return (
    <ol
      aria-label="Incident status"
      className="grid grid-cols-3 gap-1.5 text-xs font-semibold sm:grid-cols-6"
    >
      {INCIDENT_STATUSES.map((s, i) => (
        <li
          key={s}
          aria-current={i === current ? 'step' : undefined}
          className={cn(
            'rounded-md px-2.5 py-2',
            i < current && 'bg-primary/10 text-primary',
            i === current && 'bg-primary text-primary-foreground',
            i > current && 'bg-muted text-muted-foreground',
          )}
        >
          {i < current && <span aria-hidden="true">✓ </span>}
          {STATUS_LABEL[s]}
        </li>
      ))}
    </ol>
  );
}
