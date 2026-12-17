import { type IncidentSummary } from '@incident/shared';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@incident/ui';
import { Link } from 'react-router';
import { Timestamp } from '@/components/timestamp';
import { incidentRef } from '../labels';
import { SeverityBadge } from './severity-badge';
import { StatusLabel } from './status-label';

export function IncidentsTable({ incidents }: { incidents: IncidentSummary[] }) {
  return (
    <Table className="min-w-[760px]">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-24">#</TableHead>
          <TableHead>Title</TableHead>
          <TableHead className="w-24">Severity</TableHead>
          <TableHead className="w-36">Status</TableHead>
          <TableHead className="w-48">Services</TableHead>
          <TableHead className="w-36">Next update</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {incidents.map((incident) => (
          <TableRow key={incident.id}>
            <TableCell className="text-muted-foreground">{incidentRef(incident.number)}</TableCell>
            <TableCell>
              <Link
                to={`/incidents/${incident.id}`}
                className="font-semibold hover:text-primary hover:underline"
              >
                {incident.title}
              </Link>
              {incident.isPrivate && (
                <span className="ml-2 text-xs text-muted-foreground">Private</span>
              )}
            </TableCell>
            <TableCell>
              <SeverityBadge severity={incident.severity} />
            </TableCell>
            <TableCell>
              <StatusLabel status={incident.status} />
            </TableCell>
            <TableCell>{incident.services.map((s) => s.name).join(', ')}</TableCell>
            <TableCell>
              {incident.nextUpdateDueAt ? (
                <NextUpdate iso={incident.nextUpdateDueAt} />
              ) : (
                <span className="text-muted-foreground">No cadence</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function NextUpdate({ iso }: { iso: string }) {
  const overdue = new Date(iso).getTime() < Date.now();
  return (
    <Timestamp
      iso={iso}
      format="relative"
      className={overdue ? 'font-semibold text-destructive' : undefined}
    />
  );
}
