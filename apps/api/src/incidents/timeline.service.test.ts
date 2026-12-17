import { NotFoundException } from '@nestjs/common';
import { TIMELINE_PAGE_SIZE } from '@incident/shared';
import { describe, expect, it, vi } from 'vitest';
import { type WorkspaceContext } from '../common/workspace-context';
import { type PrismaService } from '../prisma/prisma.service';
import { TimelineService } from './timeline.service';

const INCIDENT = '11111111-1111-4111-8111-111111111111';
const WS = 'ws-1';

/** n entries, newest first, with ids that end in their index. */
function rows(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    occurredAt: new Date(Date.UTC(2026, 11, 17, 10, 0, 0) - i * 1000),
    type: 'system' as const,
    content: `entry ${i}`,
  }));
}

function setup({ exists = true, found = rows(0) } = {}) {
  const prisma = {
    incident: { count: vi.fn().mockResolvedValue(exists ? 1 : 0) },
    timelineEntry: {
      findMany: vi.fn().mockResolvedValue(found),
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: '99999999-9999-4999-8999-999999999999',
          occurredAt: (data.occurredAt as Date | undefined) ?? new Date('2026-12-17T10:00:00Z'),
          type: data.type,
          content: data.content,
        }),
      ),
    },
  };
  const service = new TimelineService(
    prisma as unknown as PrismaService,
    { id: WS } as WorkspaceContext,
  );
  return { service, prisma };
}

describe('TimelineService.list (NFR-4)', () => {
  it('reads one page plus one, newest first, inside the workspace', async () => {
    const { service, prisma } = setup();
    await service.list(INCIDENT);

    expect(prisma.timelineEntry.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { incidentId: INCIDENT, workspaceId: WS },
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        take: TIMELINE_PAGE_SIZE + 1,
      }),
    );
    const args = prisma.timelineEntry.findMany.mock.calls[0]?.[0];
    expect(args.cursor).toBeUndefined();
    expect(args.skip).toBeUndefined();
  });

  it('returns a cursor when there are more entries than one page', async () => {
    const found = rows(TIMELINE_PAGE_SIZE + 1);
    const { service } = setup({ found });
    const page = await service.list(INCIDENT);

    expect(page.items).toHaveLength(TIMELINE_PAGE_SIZE);
    expect(page.nextCursor).toBe(found[TIMELINE_PAGE_SIZE - 1]?.id);
    expect(page.items[0]?.occurredAt).toBe('2026-12-17T10:00:00.000Z');
  });

  it('returns no cursor on an exactly full last page', async () => {
    const { service } = setup({ found: rows(TIMELINE_PAGE_SIZE) });
    const page = await service.list(INCIDENT);
    expect(page.items).toHaveLength(TIMELINE_PAGE_SIZE);
    expect(page.nextCursor).toBeNull();
  });

  it('returns an empty page with no cursor', async () => {
    const { service } = setup();
    expect(await service.list(INCIDENT)).toEqual({ items: [], nextCursor: null });
  });

  it('continues after the cursor entry, skipping it', async () => {
    const { service, prisma } = setup();
    const cursor = rows(1)[0]?.id as string;
    await service.list(INCIDENT, cursor);

    expect(prisma.timelineEntry.findMany.mock.calls[0]?.[0]).toMatchObject({
      cursor: { id: cursor },
      skip: 1,
    });
  });

  it('answers 404 for an incident outside the workspace, without reading entries', async () => {
    const { service, prisma } = setup({ exists: false });
    await expect(service.list(INCIDENT)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.incident.count).toHaveBeenCalledWith({
      where: { id: INCIDENT, workspaceId: WS },
    });
    expect(prisma.timelineEntry.findMany).not.toHaveBeenCalled();
  });
});

describe('TimelineService.create (FR-6.3)', () => {
  it('adds a manual entry at the current time when none is given', async () => {
    const { service, prisma } = setup();
    const entry = await service.create(INCIDENT, { content: 'Rolled back deploy' });

    const data = prisma.timelineEntry.create.mock.calls[0]?.[0]?.data;
    expect(data).toEqual({
      workspaceId: WS,
      incidentId: INCIDENT,
      type: 'manual',
      content: 'Rolled back deploy',
    });
    expect(entry).toMatchObject({ type: 'manual', content: 'Rolled back deploy' });
  });

  it('keeps a back-dated time', async () => {
    const { service, prisma } = setup();
    const entry = await service.create(INCIDENT, {
      content: 'First alert fired',
      occurredAt: '2026-12-17T08:45:00.000Z',
    });

    expect(prisma.timelineEntry.create.mock.calls[0]?.[0].data.occurredAt).toEqual(
      new Date('2026-12-17T08:45:00.000Z'),
    );
    expect(entry.occurredAt).toBe('2026-12-17T08:45:00.000Z');
  });

  it('answers 404 for an unknown incident, without writing', async () => {
    const { service, prisma } = setup({ exists: false });
    await expect(service.create(INCIDENT, { content: 'x' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.timelineEntry.create).not.toHaveBeenCalled();
  });
});
