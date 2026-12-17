import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Prisma } from '@incident/db';
import {
  canTransition,
  declareIncidentSchema,
  incidentListQuerySchema,
  isOpenStatus,
  OPEN_STATUSES,
  UPDATE_CADENCE_MINUTES,
  type ChangeStatusInput,
  type IncidentDetail,
  type IncidentStatus,
  type IncidentSummary,
  type Severity,
  type UpdateIncidentInput,
} from '@incident/shared';
import { type z } from 'zod';
import { WorkspaceContext } from '../common/workspace-context';
import { PrismaService } from '../prisma/prisma.service';
import { incidentInclude, toIncidentDetail, toIncidentSummary } from './incident.mapper';

type ListQuery = z.output<typeof incidentListQuerySchema>;
type DeclareInput = z.output<typeof declareIncidentSchema>;

/** When the next status update is due, or null when no reminders apply (FR-4.2). */
export function nextUpdateDue(
  severity: Severity,
  status: IncidentStatus,
  from = new Date(),
): Date | null {
  const minutes = UPDATE_CADENCE_MINUTES[severity];
  if (minutes === null || !isOpenStatus(status)) return null;
  return new Date(from.getTime() + minutes * 60_000);
}

const STATUS_LABEL: Record<IncidentStatus, string> = {
  triage: 'Triage',
  investigating: 'Investigating',
  mitigated: 'Mitigated',
  resolved: 'Resolved',
  postmortem: 'Postmortem',
  closed: 'Closed',
};

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspace: WorkspaceContext,
  ) {}

  async list(query: ListQuery): Promise<IncidentSummary[]> {
    const where: Prisma.IncidentWhereInput = {
      workspaceId: this.workspace.id,
      severity: query.severity,
      status: query.status ?? (query.open ? { in: [...OPEN_STATUSES] } : undefined),
      services: query.serviceId ? { some: { serviceId: query.serviceId } } : undefined,
    };
    const rows = await this.prisma.incident.findMany({
      where,
      include: incidentInclude,
      // Severity enum order puts SEV1 first.
      orderBy: [{ severity: 'asc' }, { declaredAt: 'desc' }],
      take: 200,
    });
    return rows.map(toIncidentSummary);
  }

  async get(id: string): Promise<IncidentDetail> {
    const row = await this.prisma.incident.findFirst({
      where: { id, workspaceId: this.workspace.id },
      include: incidentInclude,
    });
    if (!row) throw new NotFoundException('Incident not found');
    return toIncidentDetail(row);
  }

  /** Declare an incident with its services and first timeline entry, atomically (FR-1.1). */
  async declare(input: DeclareInput): Promise<IncidentDetail> {
    const workspaceId = this.workspace.id;
    const serviceIds = [...new Set(input.serviceIds)];
    const found = await this.prisma.service.count({
      where: { workspaceId, id: { in: serviceIds } },
    });
    if (found !== serviceIds.length) throw new BadRequestException('Unknown service');

    const row = await this.prisma.incident.create({
      data: {
        workspaceId,
        title: input.title,
        severity: input.severity,
        isPrivate: input.isPrivate,
        nextUpdateDueAt: nextUpdateDue(input.severity, 'triage'),
        services: { create: serviceIds.map((serviceId) => ({ workspaceId, serviceId })) },
        timeline: {
          create: {
            workspaceId,
            type: 'system',
            content: `Incident declared as ${input.severity}`,
          },
        },
      },
      include: incidentInclude,
    });
    return toIncidentDetail(row);
  }

  /** Move the incident along the state machine and log it on the timeline (FR-6.1). */
  async changeStatus(id: string, { status: to }: ChangeStatusInput): Promise<IncidentDetail> {
    const current = await this.get(id);
    if (!canTransition(current.status, to)) {
      throw new ConflictException(
        `Cannot move from ${STATUS_LABEL[current.status]} to ${STATUS_LABEL[to]}`,
      );
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      // Guard on the old status so two people clicking at once cannot both move it.
      const { count } = await tx.incident.updateMany({
        where: { id, workspaceId: this.workspace.id, status: current.status },
        data: {
          status: to,
          nextUpdateDueAt: nextUpdateDue(current.severity, to, now),
          ...(to === 'mitigated' && { mitigatedAt: now }),
          ...(to === 'resolved' && { resolvedAt: now }),
        },
      });
      if (count === 0) throw new ConflictException('The incident changed, reload and try again');

      await tx.timelineEntry.create({
        data: {
          workspaceId: this.workspace.id,
          incidentId: id,
          type: 'system',
          occurredAt: now,
          content: `Status changed ${STATUS_LABEL[current.status]} → ${STATUS_LABEL[to]}`,
          metadata: { from: current.status, to },
        },
      });
    });
    return this.get(id);
  }

  /** Edit the text fields on the incident page. */
  async update(id: string, input: UpdateIncidentInput): Promise<IncidentDetail> {
    const { count } = await this.prisma.incident.updateMany({
      where: { id, workspaceId: this.workspace.id },
      data: input,
    });
    if (count === 0) throw new NotFoundException('Incident not found');
    return this.get(id);
  }
}
