import { incidentDetailSchema, incidentSummarySchema } from '@incident/shared';
import { describe, expect, it } from 'vitest';
import { toIncidentDetail, toIncidentSummary, toTimelineEntry } from './incident.mapper';

const row = {
  id: '11111111-1111-4111-8111-111111111111',
  workspaceId: 'ws',
  number: 42,
  title: 'Checkout failing',
  severity: 'SEV1',
  status: 'resolved',
  isPrivate: true,
  services: [
    {
      serviceStatus: 'degraded',
      service: { id: '22222222-2222-4222-8222-222222222222', name: 'Checkout' },
    },
  ],
  declaredAt: new Date('2026-12-17T09:00:00.000Z'),
  nextUpdateDueAt: null,
  summary: 'Card payments failed',
  customerImpact: 'No checkouts',
  currentHypothesis: null,
  mitigatedAt: new Date('2026-12-17T09:30:00.000Z'),
  resolvedAt: new Date('2026-12-17T10:00:00.000Z'),
} as unknown as Parameters<typeof toIncidentDetail>[0];

describe('incident mapper', () => {
  it('maps a row to the shared summary shape with ISO UTC dates (NFR-12)', () => {
    const summary = toIncidentSummary(row);
    expect(incidentSummarySchema.strict().parse(summary)).toEqual(summary);
    expect(summary).toMatchObject({
      number: 42,
      isPrivate: true,
      declaredAt: '2026-12-17T09:00:00.000Z',
      nextUpdateDueAt: null,
      services: [
        { id: '22222222-2222-4222-8222-222222222222', name: 'Checkout', status: 'degraded' },
      ],
    });
  });

  it('maps the detail fields and keeps nulls as null', () => {
    const detail = toIncidentDetail(row);
    expect(incidentDetailSchema.strict().parse(detail)).toEqual(detail);
    expect(detail).toMatchObject({
      summary: 'Card payments failed',
      currentHypothesis: null,
      mitigatedAt: '2026-12-17T09:30:00.000Z',
      resolvedAt: '2026-12-17T10:00:00.000Z',
    });
  });

  it('never leaks database-only columns such as workspaceId', () => {
    expect(toIncidentDetail(row)).not.toHaveProperty('workspaceId');
  });

  it('maps a timeline row', () => {
    expect(
      toTimelineEntry({
        id: '33333333-3333-4333-8333-333333333333',
        occurredAt: new Date('2026-12-17T09:05:00.000Z'),
        type: 'manual',
        content: 'Rolled back',
      }),
    ).toEqual({
      id: '33333333-3333-4333-8333-333333333333',
      occurredAt: '2026-12-17T09:05:00.000Z',
      type: 'manual',
      content: 'Rolled back',
    });
  });
});
