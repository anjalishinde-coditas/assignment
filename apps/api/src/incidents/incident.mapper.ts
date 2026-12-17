import { type Prisma, type TimelineEntry as TimelineEntryModel } from '@incident/db';
import { type IncidentDetail, type IncidentSummary, type TimelineEntry } from '@incident/shared';

/** Relations every incident response needs. Use with findMany/findFirst `include`. */
export const incidentInclude = {
  services: {
    select: { serviceStatus: true, service: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.IncidentInclude;

type IncidentRow = Prisma.IncidentGetPayload<{ include: typeof incidentInclude }>;
type TimelineRow = Pick<TimelineEntryModel, 'id' | 'occurredAt' | 'type' | 'content'>;

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);

export function toIncidentSummary(row: IncidentRow): IncidentSummary {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    severity: row.severity,
    status: row.status,
    isPrivate: row.isPrivate,
    services: row.services.map((s) => ({
      id: s.service.id,
      name: s.service.name,
      status: s.serviceStatus,
    })),
    declaredAt: row.declaredAt.toISOString(),
    nextUpdateDueAt: iso(row.nextUpdateDueAt),
  };
}

export function toIncidentDetail(row: IncidentRow): IncidentDetail {
  return {
    ...toIncidentSummary(row),
    summary: row.summary,
    customerImpact: row.customerImpact,
    currentHypothesis: row.currentHypothesis,
    mitigatedAt: iso(row.mitigatedAt),
    resolvedAt: iso(row.resolvedAt),
  };
}

export function toTimelineEntry(row: TimelineRow): TimelineEntry {
  return {
    id: row.id,
    occurredAt: row.occurredAt.toISOString(),
    type: row.type,
    content: row.content,
  };
}
