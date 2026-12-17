import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { incidentDetailSchema, type IncidentStatus } from '@incident/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type WorkspaceContext } from '../common/workspace-context';
import { type PrismaService } from '../prisma/prisma.service';
import { IncidentsService, nextUpdateDue } from './incidents.service';

const ID = '11111111-1111-4111-8111-111111111111';
const SVC_A = '22222222-2222-4222-8222-222222222222';
const SVC_B = '33333333-3333-4333-8333-333333333333';
const WS = 'ws-1';
const NOW = new Date('2026-12-17T10:00:00.000Z');

function incidentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    number: 1,
    title: 'Checkout failing',
    severity: 'SEV1',
    status: 'triage',
    isPrivate: false,
    services: [{ serviceStatus: 'major_outage', service: { id: SVC_A, name: 'Checkout' } }],
    declaredAt: NOW,
    nextUpdateDueAt: null,
    summary: null,
    customerImpact: null,
    currentHypothesis: null,
    mitigatedAt: null,
    resolvedAt: null,
    ...overrides,
  };
}

function setup(row: ReturnType<typeof incidentRow> | null = incidentRow()) {
  const tx = {
    incident: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    timelineEntry: { create: vi.fn().mockResolvedValue({}) },
  };
  const prisma = {
    incident: {
      findFirst: vi.fn().mockResolvedValue(row),
      findMany: vi.fn().mockResolvedValue(row ? [row] : []),
      create: vi.fn().mockResolvedValue(row),
      updateMany: vi.fn().mockResolvedValue({ count: row ? 1 : 0 }),
    },
    service: { count: vi.fn().mockResolvedValue(1) },
    $transaction: vi.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
  };
  const workspace = { id: WS } as WorkspaceContext;
  const service = new IncidentsService(prisma as unknown as PrismaService, workspace);
  return { service, prisma, tx };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('IncidentsService.list (FR-3.3)', () => {
  it('returns only open incidents of this workspace by default, SEV1 first', async () => {
    const { service, prisma } = setup();
    const result = await service.list({ open: true });

    const args = prisma.incident.findMany.mock.calls[0]?.[0];
    expect(args.where).toMatchObject({
      workspaceId: WS,
      status: { in: ['triage', 'investigating', 'mitigated'] },
    });
    expect(args.orderBy).toEqual([{ severity: 'asc' }, { declaredAt: 'desc' }]);
    expect(result).toHaveLength(1);
    expect(result[0]?.services).toEqual([{ id: SVC_A, name: 'Checkout', status: 'major_outage' }]);
  });

  it('shows every status when open is false', async () => {
    const { service, prisma } = setup();
    await service.list({ open: false });
    expect(prisma.incident.findMany.mock.calls[0]?.[0].where.status).toBeUndefined();
  });

  it('lets an explicit status filter win over the open default', async () => {
    const { service, prisma } = setup();
    await service.list({ open: true, status: 'resolved' });
    expect(prisma.incident.findMany.mock.calls[0]?.[0].where.status).toBe('resolved');
  });

  it('filters by severity and affected service', async () => {
    const { service, prisma } = setup();
    await service.list({ open: true, severity: 'SEV2', serviceId: SVC_A });
    expect(prisma.incident.findMany.mock.calls[0]?.[0].where).toMatchObject({
      severity: 'SEV2',
      services: { some: { serviceId: SVC_A } },
    });
  });
});

describe('IncidentsService.get', () => {
  it('looks the incident up inside the workspace and returns the shared shape', async () => {
    const { service, prisma } = setup();
    const result = await service.get(ID);

    expect(prisma.incident.findFirst.mock.calls[0]?.[0].where).toEqual({ id: ID, workspaceId: WS });
    expect(incidentDetailSchema.parse(result)).toEqual(result);
    expect(result.declaredAt).toBe(NOW.toISOString());
  });

  it('answers 404 when the incident is missing or in another workspace', async () => {
    const { service } = setup(null);
    await expect(service.get(ID)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('IncidentsService.declare (FR-1.1)', () => {
  it('creates the incident in Triage with its services and a system timeline entry', async () => {
    const { service, prisma } = setup();
    await service.declare({
      title: 'Checkout failing',
      severity: 'SEV1',
      serviceIds: [SVC_A],
      isPrivate: false,
    });

    const data = prisma.incident.create.mock.calls[0]?.[0]?.data;
    expect(data).toMatchObject({
      workspaceId: WS,
      title: 'Checkout failing',
      severity: 'SEV1',
      isPrivate: false,
      services: { create: [{ workspaceId: WS, serviceId: SVC_A }] },
      timeline: {
        create: { workspaceId: WS, type: 'system', content: 'Incident declared as SEV1' },
      },
    });
  });

  it('sets the first update due time from the severity cadence (FR-4.2)', async () => {
    const { service, prisma } = setup();
    await service.declare({
      title: 'x'.repeat(3),
      severity: 'SEV2',
      serviceIds: [SVC_A],
      isPrivate: false,
    });
    expect(prisma.incident.create.mock.calls[0]?.[0].data.nextUpdateDueAt).toEqual(
      new Date('2026-12-17T11:00:00.000Z'),
    );
  });

  it('leaves the update due time empty for SEV3 and SEV4', async () => {
    const { service, prisma } = setup();
    await service.declare({
      title: 'Slow search',
      severity: 'SEV4',
      serviceIds: [SVC_A],
      isPrivate: false,
    });
    expect(prisma.incident.create.mock.calls[0]?.[0].data.nextUpdateDueAt).toBeNull();
  });

  it('keeps the private flag (NFR-6)', async () => {
    const { service, prisma } = setup();
    await service.declare({
      title: 'Data leak',
      severity: 'SEV1',
      serviceIds: [SVC_A],
      isPrivate: true,
    });
    expect(prisma.incident.create.mock.calls[0]?.[0].data.isPrivate).toBe(true);
  });

  it('counts a service picked twice only once', async () => {
    const { service, prisma } = setup();
    await service.declare({
      title: 'Checkout failing',
      severity: 'SEV1',
      serviceIds: [SVC_A, SVC_A],
      isPrivate: false,
    });

    expect(prisma.service.count.mock.calls[0]?.[0].where).toEqual({
      workspaceId: WS,
      id: { in: [SVC_A] },
    });
    expect(prisma.incident.create.mock.calls[0]?.[0].data.services.create).toHaveLength(1);
  });

  it('answers 400 when a service is unknown or in another workspace, without creating', async () => {
    const { service, prisma } = setup();
    prisma.service.count.mockResolvedValue(1);
    await expect(
      service.declare({
        title: 'Checkout failing',
        severity: 'SEV1',
        serviceIds: [SVC_A, SVC_B],
        isPrivate: false,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.incident.create).not.toHaveBeenCalled();
  });
});

describe('IncidentsService.changeStatus', () => {
  it('rejects a move the state machine does not allow, without writing', async () => {
    const { service, prisma } = setup(incidentRow({ status: 'triage' }));
    const error = await service.changeStatus(ID, { status: 'resolved' }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).message).toBe('Cannot move from Triage to Resolved');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('answers 404 for a missing incident', async () => {
    const { service } = setup(null);
    await expect(service.changeStatus(ID, { status: 'investigating' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('guards the update on the old status and workspace, and logs it on the timeline (FR-6.1)', async () => {
    const { service, tx } = setup(incidentRow({ status: 'triage' }));
    await service.changeStatus(ID, { status: 'investigating' });

    expect(tx.incident.updateMany).toHaveBeenCalledWith({
      where: { id: ID, workspaceId: WS, status: 'triage' },
      data: { status: 'investigating', nextUpdateDueAt: new Date('2026-12-17T10:30:00.000Z') },
    });
    expect(tx.timelineEntry.create).toHaveBeenCalledWith({
      data: {
        workspaceId: WS,
        incidentId: ID,
        type: 'system',
        occurredAt: NOW,
        content: 'Status changed Triage → Investigating',
        metadata: { from: 'triage', to: 'investigating' },
      },
    });
  });

  it('stamps mitigatedAt when moving to Mitigated (FR-6.4)', async () => {
    const { service, tx } = setup(incidentRow({ status: 'investigating' }));
    await service.changeStatus(ID, { status: 'mitigated' });
    expect(tx.incident.updateMany.mock.calls[0]?.[0].data).toMatchObject({ mitigatedAt: NOW });
  });

  it('stamps resolvedAt and stops update reminders when moving to Resolved (FR-6.4, FR-4.2)', async () => {
    const { service, tx } = setup(incidentRow({ status: 'mitigated' }));
    await service.changeStatus(ID, { status: 'resolved' });

    const data = tx.incident.updateMany.mock.calls[0]?.[0]?.data;
    expect(data).toMatchObject({ resolvedAt: NOW, nextUpdateDueAt: null });
    expect(data.mitigatedAt).toBeUndefined();
  });

  it('allows Mitigated back to Investigating without new timestamps', async () => {
    const { service, tx } = setup(incidentRow({ status: 'mitigated' }));
    await service.changeStatus(ID, { status: 'investigating' });

    const data = tx.incident.updateMany.mock.calls[0]?.[0]?.data;
    expect(data.mitigatedAt).toBeUndefined();
    expect(data.resolvedAt).toBeUndefined();
  });

  it('answers 409 and writes no timeline entry when someone else moved it first', async () => {
    const { service, tx } = setup(incidentRow({ status: 'triage' }));
    tx.incident.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.changeStatus(ID, { status: 'investigating' })).rejects.toThrow(
      'The incident changed, reload and try again',
    );
    expect(tx.timelineEntry.create).not.toHaveBeenCalled();
  });
});

describe('IncidentsService.update', () => {
  it('updates only within the workspace and returns the fresh incident', async () => {
    const { service, prisma } = setup();
    const result = await service.update(ID, { currentHypothesis: 'Bad deploy' });

    expect(prisma.incident.updateMany).toHaveBeenCalledWith({
      where: { id: ID, workspaceId: WS },
      data: { currentHypothesis: 'Bad deploy' },
    });
    expect(result.id).toBe(ID);
  });

  it('answers 404 when nothing matched', async () => {
    const { service } = setup(null);
    await expect(service.update(ID, { summary: 'x' })).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('nextUpdateDue (FR-4.2)', () => {
  const from = new Date('2026-12-17T10:00:00Z');

  it('uses the severity cadence while the incident is open', () => {
    expect(nextUpdateDue('SEV1', 'investigating', from)?.toISOString()).toBe(
      '2026-12-17T10:30:00.000Z',
    );
    expect(nextUpdateDue('SEV2', 'triage', from)?.toISOString()).toBe('2026-12-17T11:00:00.000Z');
    expect(nextUpdateDue('SEV1', 'mitigated', from)?.toISOString()).toBe(
      '2026-12-17T10:30:00.000Z',
    );
  });

  it('is null for low severities and once resolved', () => {
    expect(nextUpdateDue('SEV3', 'investigating', from)).toBeNull();
    expect(nextUpdateDue('SEV4', 'triage', from)).toBeNull();
    for (const s of ['resolved', 'postmortem', 'closed'] as IncidentStatus[]) {
      expect(nextUpdateDue('SEV1', s, from)).toBeNull();
    }
  });

  it('counts from now when no time is given', () => {
    expect(nextUpdateDue('SEV1', 'triage')?.toISOString()).toBe('2026-12-17T10:30:00.000Z');
  });
});
