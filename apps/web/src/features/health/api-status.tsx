import { cn } from '@incident/ui';
import { useHealth } from './health-api';

/** Small dot in the header: green when the API and database answer. */
export function ApiStatus() {
  const { data, isError } = useHealth();
  const ok = data?.status === 'ok';
  const label = isError ? 'API unreachable' : !data ? 'Connecting…' : ok ? 'Live' : 'Degraded';

  return (
    <span role="status" className="inline-flex items-center gap-2 text-xs font-medium">
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          ok ? 'bg-green-600' : isError || data ? 'bg-destructive' : 'bg-muted-foreground',
        )}
      />
      <span className={cn(ok ? 'text-green-800' : 'text-muted-foreground')}>{label}</span>
    </span>
  );
}
