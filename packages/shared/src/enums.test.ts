import { describe, expect, it } from 'vitest';
import { healthResponseSchema, incidentStatusSchema, severitySchema } from './index';

describe('shared enums', () => {
  it('accepts known severities and rejects unknown ones', () => {
    expect(severitySchema.parse('SEV1')).toBe('SEV1');
    expect(severitySchema.safeParse('SEV5').success).toBe(false);
  });

  it('has 6 incident states, starting at triage', () => {
    expect(incidentStatusSchema.options).toHaveLength(6);
    expect(incidentStatusSchema.options[0]).toBe('triage');
  });
});

describe('healthResponseSchema', () => {
  it('parses a valid health response', () => {
    const body = { status: 'ok', database: 'up', version: '0.0.0', time: new Date().toISOString() };
    expect(healthResponseSchema.parse(body)).toEqual(body);
  });
});
