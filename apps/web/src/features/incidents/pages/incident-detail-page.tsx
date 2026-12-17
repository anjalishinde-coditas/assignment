import { Card } from '@incident/ui';
import { Link, useParams } from 'react-router';
import { Loading, QueryError } from '@/components/query-status';
import { Timestamp } from '@/components/timestamp';
import { EditableText } from '../components/editable-text';
import { IncidentSidebar } from '../components/incident-sidebar';
import { IncidentTimeline } from '../components/incident-timeline';
import { SeverityBadge } from '../components/severity-badge';
import { StatusActions } from '../components/status-actions';
import { StatusStepper } from '../components/status-stepper';
import { incidentRef } from '../labels';
import { useIncident, useUpdateIncident } from '../incidents-queries';

/** Live incident page (FR-3.1). */
export function IncidentDetailPage() {
  const { id = '' } = useParams();
  const incident = useIncident(id);
  const update = useUpdateIncident(id);

  if (incident.isPending) return <Loading label="Loading incident…" />;
  if (incident.isError) {
    return <QueryError error={incident.error} onRetry={() => void incident.refetch()} />;
  }
  const data = incident.data;

  return (
    <div className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-medium text-primary hover:underline">
        ← Open incidents
      </Link>

      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-muted-foreground">
              <span className="font-semibold">{incidentRef(data.number)}</span>
              <SeverityBadge severity={data.severity} />
              {data.isPrivate && <span>Private</span>}
              <span>
                Declared <Timestamp iso={data.declaredAt} format="relative" />
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{data.title}</h1>
          </div>
          <StatusActions incidentId={data.id} status={data.status} />
        </div>

        <StatusStepper status={data.status} />

        <div className="grid gap-4 md:grid-cols-2">
          <EditableText
            label="Customer impact"
            value={data.customerImpact}
            placeholder="Who is affected, and how?"
            saving={update.isPending}
            onSave={(customerImpact) => update.mutateAsync({ customerImpact })}
          />
          <EditableText
            label="Current hypothesis"
            value={data.currentHypothesis}
            placeholder="What do we think is causing it?"
            saving={update.isPending}
            onSave={(currentHypothesis) => update.mutateAsync({ currentHypothesis })}
          />
        </div>
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <IncidentTimeline incidentId={data.id} />
        <IncidentSidebar incident={data} />
      </div>
    </div>
  );
}
