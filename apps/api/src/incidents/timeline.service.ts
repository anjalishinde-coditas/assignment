import { Injectable, NotFoundException } from '@nestjs/common';
import {
  TIMELINE_PAGE_SIZE,
  type CreateTimelineEntryInput,
  type TimelineEntry,
  type TimelinePage,
} from '@incident/shared';
import { WorkspaceContext } from '../common/workspace-context';
import { PrismaService } from '../prisma/prisma.service';
import { toTimelineEntry } from './incident.mapper';

const entrySelect = { id: true, occurredAt: true, type: true, content: true } as const;

@Injectable()
export class TimelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspace: WorkspaceContext,
  ) {}

  /** Newest first, one page at a time, so 10,000 entries stay fast (NFR-4). */
  async list(incidentId: string, cursor?: string): Promise<TimelinePage> {
    await this.assertIncident(incidentId);
    const rows = await this.prisma.timelineEntry.findMany({
      where: { incidentId, workspaceId: this.workspace.id },
      select: entrySelect,
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      take: TIMELINE_PAGE_SIZE + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const hasMore = rows.length > TIMELINE_PAGE_SIZE;
    const items = rows.slice(0, TIMELINE_PAGE_SIZE).map(toTimelineEntry);
    return { items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
  }

  /** A scribe's manual note, optionally back-dated (FR-6.3). */
  async create(incidentId: string, input: CreateTimelineEntryInput): Promise<TimelineEntry> {
    await this.assertIncident(incidentId);
    const row = await this.prisma.timelineEntry.create({
      data: {
        workspaceId: this.workspace.id,
        incidentId,
        type: 'manual',
        content: input.content,
        ...(input.occurredAt && { occurredAt: new Date(input.occurredAt) }),
      },
      select: entrySelect,
    });
    return toTimelineEntry(row);
  }

  private async assertIncident(id: string): Promise<void> {
    const found = await this.prisma.incident.count({
      where: { id, workspaceId: this.workspace.id },
    });
    if (!found) throw new NotFoundException('Incident not found');
  }
}
