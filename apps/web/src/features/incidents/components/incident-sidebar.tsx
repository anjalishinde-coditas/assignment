import { type IncidentDetail } from '@incident/shared';
import { Card, CardContent, CardHeader, CardTitle, cn } from '@incident/ui';
import { Timestamp } from '@/components/timestamp';
import { SERVICE_STATUS_LABEL } from '../labels';

/** Right-hand column of the incident page: update due, services, key times. */
export function IncidentSidebar({ incident }: { incident: IncidentDetail }) {
  return (
    <aside className="flex flex-col gap-4">
      {incident.nextUpdateDueAt && (
        <section className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive">
          <h2 className="text-xs font-semibold uppercase tracking-wide">Next update due</h2>
          <p className="mt-1 text-2xl font-bold">
            <Timestamp iso={incident.nextUpdateDueAt} format="relative" />
          </p>
          <p className="text-sm">
            at <Timestamp iso={incident.nextUpdateDueAt} format="time" />
          </p>
        </section>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Affected services</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          {incident.services.map((s) => (
            <div key={s.id} className="flex justify-between gap-2">
              <span>{s.name}</span>
              <span
                className={cn(
                  'font-semibold',
                  s.status === 'major_outage' && 'text-destructive',
                  s.status === 'operational' && 'text-green-800',
                )}
              >
                {SERVICE_STATUS_LABEL[s.status]}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Key times</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <KeyTime label="Declared" iso={incident.declaredAt} />
            <KeyTime label="Mitigated" iso={incident.mitigatedAt} />
            <KeyTime label="Resolved" iso={incident.resolvedAt} />
          </dl>
        </CardContent>
      </Card>
    </aside>
  );
}

function KeyTime({ label, iso }: { label: string; iso: string | null }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{iso ? <Timestamp iso={iso} /> : '—'}</dd>
    </>
  );
}
