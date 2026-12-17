import { describe, expect, it } from 'vitest';
import {
  changeStatusSchema,
  declareIncidentSchema,
  incidentDetailSchema,
  incidentListQuerySchema,
  updateIncidentSchema,
} from './incident';
import { serviceListSchema } from './service';
import { createTimelineEntrySchema, timelinePageSchema, timelineQuerySchema } from './timeline';

const SERVICE_ID = '22222222-2222-4222-8222-222222222222';
const INCIDENT_ID = '11111111-1111-4111-8111-111111111111';

function messages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((i) => i.message) ?? [];
}

describe('declareIncidentSchema (FR-1.1)', () => {
  const valid = { title: 'Checkout failing', severity: 'SEV1', serviceIds: [SERVICE_ID] };

  it('accepts a title, severity and one service, and defaults isPrivate to false', () => {
    expect(declareIncidentSchema.parse(valid)).toEqual({ ...valid, isPrivate: false });
  });

  it('keeps isPrivate when given (NFR-6)', () => {
    expect(declareIncidentSchema.parse({ ...valid, isPrivate: true }).isPrivate).toBe(true);
  });

  it('trims the title', () => {
    expect(declareIncidentSchema.parse({ ...valid, title: '  Checkout failing  ' }).title).toBe(
      'Checkout failing',
    );
  });

  it('rejects a title under 3 characters after trimming, with a readable message', () => {
    const result = declareIncidentSchema.safeParse({ ...valid, title: '  ab  ' });
    expect(result.success).toBe(false);
    expect(messages(result)).toContain('Give the incident a short title');
  });

  it('accepts a 200-character title and rejects 201', () => {
    expect(declareIncidentSchema.safeParse({ ...valid, title: 'a'.repeat(200) }).success).toBe(
      true,
    );
    expect(declareIncidentSchema.safeParse({ ...valid, title: 'a'.repeat(201) }).success).toBe(
      false,
    );
  });

  it('requires at least one affected service', () => {
    const result = declareIncidentSchema.safeParse({ ...valid, serviceIds: [] });
    expect(messages(result)).toContain('Pick at least one affected service');
  });

  it('rejects a service id that is not a UUID', () => {
    expect(declareIncidentSchema.safeParse({ ...valid, serviceIds: ['abc'] }).success).toBe(false);
  });

  it('rejects an unknown severity', () => {
    expect(declareIncidentSchema.safeParse({ ...valid, severity: 'SEV0' }).success).toBe(false);
  });
});

describe('incidentListQuerySchema (FR-3.3)', () => {
  it('shows only open incidents by default', () => {
    expect(incidentListQuerySchema.parse({}).open).toBe(true);
  });

  it('turns open=false into false and open=true into true', () => {
    expect(incidentListQuerySchema.parse({ open: 'false' }).open).toBe(false);
    expect(incidentListQuerySchema.parse({ open: 'true' }).open).toBe(true);
  });

  it('rejects other values for open', () => {
    expect(incidentListQuerySchema.safeParse({ open: 'yes' }).success).toBe(false);
  });

  it('accepts severity, status and service filters', () => {
    expect(
      incidentListQuerySchema.parse({
        severity: 'SEV2',
        status: 'resolved',
        serviceId: SERVICE_ID,
      }),
    ).toEqual({ severity: 'SEV2', status: 'resolved', serviceId: SERVICE_ID, open: true });
  });

  it('rejects an unknown status and a non-UUID service', () => {
    expect(incidentListQuerySchema.safeParse({ status: 'done' }).success).toBe(false);
    expect(incidentListQuerySchema.safeParse({ serviceId: '1' }).success).toBe(false);
  });
});

describe('changeStatusSchema', () => {
  it('accepts a known status only', () => {
    expect(changeStatusSchema.parse({ status: 'mitigated' })).toEqual({ status: 'mitigated' });
    expect(changeStatusSchema.safeParse({ status: 'fixed' }).success).toBe(false);
    expect(changeStatusSchema.safeParse({}).success).toBe(false);
  });
});

describe('updateIncidentSchema', () => {
  it('allows editing any one field on its own', () => {
    expect(updateIncidentSchema.parse({ currentHypothesis: 'Bad deploy' })).toEqual({
      currentHypothesis: 'Bad deploy',
    });
    expect(updateIncidentSchema.parse({})).toEqual({});
  });

  it('allows clearing a field with null', () => {
    expect(updateIncidentSchema.parse({ customerImpact: null })).toEqual({ customerImpact: null });
  });

  it('trims text', () => {
    expect(updateIncidentSchema.parse({ summary: '  x  ' }).summary).toBe('x');
  });

  it('enforces the length limits', () => {
    expect(updateIncidentSchema.safeParse({ summary: 'a'.repeat(5000) }).success).toBe(true);
    expect(updateIncidentSchema.safeParse({ summary: 'a'.repeat(5001) }).success).toBe(false);
    expect(updateIncidentSchema.safeParse({ customerImpact: 'a'.repeat(2001) }).success).toBe(
      false,
    );
    expect(updateIncidentSchema.safeParse({ currentHypothesis: 'a'.repeat(2001) }).success).toBe(
      false,
    );
  });
});

describe('createTimelineEntrySchema (FR-6.3)', () => {
  it('accepts a note with no time', () => {
    expect(createTimelineEntrySchema.parse({ content: ' Rolled back ' })).toEqual({
      content: 'Rolled back',
    });
  });

  it('accepts a back-dated note with an ISO time', () => {
    const input = { content: 'Alert fired', occurredAt: '2026-12-17T09:00:00.000Z' };
    expect(createTimelineEntrySchema.parse(input)).toEqual(input);
  });

  it('rejects an empty or whitespace-only note', () => {
    const result = createTimelineEntrySchema.safeParse({ content: '   ' });
    expect(messages(result)).toContain('Write a note first');
  });

  it('rejects a note over 5000 characters', () => {
    expect(createTimelineEntrySchema.safeParse({ content: 'a'.repeat(5001) }).success).toBe(false);
  });

  it('rejects a time that is not ISO 8601', () => {
    expect(
      createTimelineEntrySchema.safeParse({ content: 'x', occurredAt: '17/12/2026 09:00' }).success,
    ).toBe(false);
  });
});

describe('timeline paging (NFR-4)', () => {
  it('takes an optional UUID cursor', () => {
    expect(timelineQuerySchema.parse({})).toEqual({});
    expect(timelineQuerySchema.parse({ cursor: INCIDENT_ID })).toEqual({ cursor: INCIDENT_ID });
    expect(timelineQuerySchema.safeParse({ cursor: '50' }).success).toBe(false);
  });

  it('parses a page with a null cursor on the last page', () => {
    const page = {
      items: [
        { id: INCIDENT_ID, occurredAt: '2026-12-17T09:00:00.000Z', type: 'system', content: 'x' },
      ],
      nextCursor: null,
    };
    expect(timelinePageSchema.parse(page)).toEqual(page);
  });

  it('rejects an unknown entry type', () => {
    const page = {
      items: [{ id: INCIDENT_ID, occurredAt: '2026-12-17T09:00:00.000Z', type: 'x', content: '' }],
      nextCursor: null,
    };
    expect(timelinePageSchema.safeParse(page).success).toBe(false);
  });
});

describe('response schemas', () => {
  const detail = {
    id: INCIDENT_ID,
    number: 7,
    title: 'Checkout failing',
    severity: 'SEV1',
    status: 'triage',
    isPrivate: false,
    services: [{ id: SERVICE_ID, name: 'Checkout', status: 'major_outage' }],
    declaredAt: '2026-12-17T09:00:00.000Z',
    nextUpdateDueAt: null,
    summary: null,
    customerImpact: null,
    currentHypothesis: null,
    mitigatedAt: null,
    resolvedAt: null,
  };

  it('parses an incident detail', () => {
    expect(incidentDetailSchema.parse(detail)).toEqual(detail);
  });

  it('rejects an incident number of 0 and a non-ISO date', () => {
    expect(incidentDetailSchema.safeParse({ ...detail, number: 0 }).success).toBe(false);
    expect(incidentDetailSchema.safeParse({ ...detail, declaredAt: 'today' }).success).toBe(false);
  });

  it('parses the service catalogue', () => {
    const list = [{ id: SERVICE_ID, name: 'Checkout', status: 'operational' }];
    expect(serviceListSchema.parse(list)).toEqual(list);
    expect(serviceListSchema.safeParse([{ ...list[0], status: 'down' }]).success).toBe(false);
  });
});
