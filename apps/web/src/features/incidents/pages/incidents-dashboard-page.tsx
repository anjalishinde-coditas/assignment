import { incidentStatusSchema, severitySchema, type IncidentListQuery } from '@incident/shared';
import { Button, Card } from '@incident/ui';
import { Link, useSearchParams } from 'react-router';
import { Loading, QueryError } from '@/components/query-status';
import { IncidentFilters } from '../components/incident-filters';
import { IncidentsTable } from '../components/incidents-table';
import { useIncidents } from '../incidents-queries';

/** Filters live in the URL so a filtered dashboard can be shared or bookmarked. */
function useFilterParams(): [IncidentListQuery, (next: IncidentListQuery) => void] {
  const [params, setParams] = useSearchParams();
  const filters: IncidentListQuery = {
    severity: severitySchema.safeParse(params.get('severity')).data,
    status: incidentStatusSchema.safeParse(params.get('status')).data,
    serviceId: params.get('serviceId') ?? undefined,
  };
  const setFilters = (next: IncidentListQuery) => {
    const entries = Object.entries(next).filter((e): e is [string, string] => Boolean(e[1]));
    setParams(new URLSearchParams(entries), { replace: true });
  };
  return [filters, setFilters];
}

/** Open-incidents dashboard (FR-3.3). */
export function IncidentsDashboardPage() {
  const [filters, setFilters] = useFilterParams();
  const incidents = useIncidents(filters);
  const list = incidents.data ?? [];
  const sev1 = list.filter((i) => i.severity === 'SEV1').length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Open incidents</h1>
          {incidents.data && (
            <p className="mt-1 text-sm text-muted-foreground">
              {list.length} open{sev1 > 0 && ` · ${sev1} SEV1`}
            </p>
          )}
        </div>
        <Button asChild variant="destructive" size="lg" className="px-5">
          <Link to="/incidents/new">Declare incident</Link>
        </Button>
      </div>

      <IncidentFilters value={filters} onChange={setFilters} />

      {incidents.isPending && <Loading label="Loading incidents…" />}
      {incidents.isError && (
        <QueryError error={incidents.error} onRetry={() => void incidents.refetch()} />
      )}
      {incidents.data &&
        (list.length === 0 ? (
          <Card className="p-10 text-center text-sm text-muted-foreground">
            No open incidents match these filters.
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <IncidentsTable incidents={list} />
          </Card>
        ))}

      <p className="text-xs text-muted-foreground">
        Times are in your local time. Hover a time to see UTC.
      </p>
    </div>
  );
}
