import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { type WorkspaceContext } from '../common/workspace-context';
import { type PrismaService } from '../prisma/prisma.service';
import { IncidentsService, nextUpdateDue } from './incidents.service';

const ID = '11111111-1111-4111-8111-111111111111';

function setup(status: string) {
  const row = {
    id: ID,
    number: 1,
    title: 'Checkout failing',
    severity: 'SEV1',
    status,
    isPrivate: false,
    services: [],
    declaredAt: new Date(),
    nextUpdateDueAt: null,
    summary: null,
    customerImpact: null,
    currentHypothesis: null,
    mitigatedAt: null,
    resolvedAt: null,
  };
  const prisma = {
    incident: { findFirst: vi.fn().mockResolvedValue(row) },
    $transaction: vi.fn(),
  } as unknown as PrismaService;
  const workspace = { id: 'ws' } as WorkspaceContext;
  return { service: new IncidentsService(prisma, workspace), prisma };
}

describe('IncidentsService.changeStatus', () => {
  it('rejects a move the state machine does not allow, without writing', async () => {
    const { service, prisma } = setup('triage');
    await expect(service.changeStatus(ID, { status: 'resolved' })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('nextUpdateDue', () => {
  const from = new Date('2026-12-17T10:00:00Z');

  it('uses the severity cadence while the incident is open', () => {
    expect(nextUpdateDue('SEV1', 'investigating', from)?.toISOString()).toBe(
      '2026-12-17T10:30:00.000Z',
    );
    expect(nextUpdateDue('SEV2', 'triage', from)?.toISOString()).toBe('2026-12-17T11:00:00.000Z');
  });

  it('is null for low severities and once resolved', () => {
    expect(nextUpdateDue('SEV3', 'investigating', from)).toBeNull();
    expect(nextUpdateDue('SEV1', 'resolved', from)).toBeNull();
  });
});
