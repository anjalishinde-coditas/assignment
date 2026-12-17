import { nextStatuses, type IncidentStatus } from '@incident/shared';
import { Button } from '@incident/ui';
import { STATUS_LABEL } from '../labels';
import { useChangeStatus } from '../incidents-queries';

interface StatusActionsProps {
  incidentId: string;
  status: IncidentStatus;
}

/** One button per move the state machine allows from here. */
export function StatusActions({ incidentId, status }: StatusActionsProps) {
  const change = useChangeStatus(incidentId);
  const moves = nextStatuses(status);
  if (moves.length === 0) return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        {moves.map((to, i) => (
          <Button
            key={to}
            variant={i === 0 ? 'default' : 'outline'}
            disabled={change.isPending}
            onClick={() => change.mutate({ status: to })}
          >
            {i === 0 ? `Move to ${STATUS_LABEL[to]}` : `Back to ${STATUS_LABEL[to]}`}
          </Button>
        ))}
      </div>
      {change.isError && (
        <p role="alert" className="text-sm text-destructive">
          {change.error.message}
        </p>
      )}
    </div>
  );
}
