import { describe, expect, it } from 'vitest';
import { formatLocal, formatRelative, formatUtc } from './format';

describe('formatLocal', () => {
  it('formats an ISO timestamp', () => {
    expect(formatLocal('2026-12-17T10:00:00.000Z', 'en-GB')).toMatch(/2026/);
  });
});

describe('formatUtc', () => {
  it('shows minutes in UTC', () => {
    expect(formatUtc('2026-12-17T10:05:59.000Z')).toBe('2026-12-17 10:05 UTC');
  });
});

describe('formatRelative', () => {
  const now = new Date('2026-12-17T10:00:00Z').getTime();

  it('describes future and past times', () => {
    expect(formatRelative('2026-12-17T10:08:00Z', now, 'en')).toBe('in 8 minutes');
    expect(formatRelative('2026-12-17T09:11:00Z', now, 'en')).toBe('49 minutes ago');
    expect(formatRelative('2026-12-17T12:00:00Z', now, 'en')).toBe('in 2 hours');
  });

  it('says now under a minute', () => {
    expect(formatRelative('2026-12-17T10:00:20Z', now, 'en')).toBe('this minute');
  });
});
