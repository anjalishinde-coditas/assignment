import { describe, expect, it } from 'vitest';
import { formatLocal, formatRelative, formatTime, formatUtc } from './format';

describe('formatLocal (NFR-12)', () => {
  it('formats an ISO timestamp', () => {
    expect(formatLocal('2026-12-17T10:00:00.000Z', 'en-GB')).toMatch(/2026/);
  });
});

describe('formatTime', () => {
  it('shows a short clock time', () => {
    expect(formatTime('2026-12-17T10:05:00.000Z', 'en-GB')).toMatch(/^\d{2}:\d{2}$/);
  });
});

describe('formatUtc (NFR-12)', () => {
  it('shows minutes in UTC', () => {
    expect(formatUtc('2026-12-17T10:05:59.000Z')).toBe('2026-12-17 10:05 UTC');
  });

  it('converts an offset time to UTC', () => {
    expect(formatUtc('2026-12-17T15:35:00+05:30')).toBe('2026-12-17 10:05 UTC');
  });
});

describe('formatRelative', () => {
  const now = new Date('2026-12-17T10:00:00Z').getTime();

  it('describes future and past times', () => {
    expect(formatRelative('2026-12-17T10:08:00Z', now, 'en')).toBe('in 8 minutes');
    expect(formatRelative('2026-12-17T09:11:00Z', now, 'en')).toBe('49 minutes ago');
    expect(formatRelative('2026-12-17T12:00:00Z', now, 'en')).toBe('in 2 hours');
  });

  it('says now under a minute, either side', () => {
    expect(formatRelative('2026-12-17T10:00:20Z', now, 'en')).toBe('this minute');
    expect(formatRelative('2026-12-17T09:59:40Z', now, 'en')).toBe('this minute');
  });

  it('switches unit exactly at a minute, an hour and a day', () => {
    expect(formatRelative('2026-12-17T10:01:00Z', now, 'en')).toBe('in 1 minute');
    expect(formatRelative('2026-12-17T09:00:00Z', now, 'en')).toBe('1 hour ago');
    expect(formatRelative('2026-12-15T10:00:00Z', now, 'en')).toBe('2 days ago');
  });

  it('uses words for one day', () => {
    expect(formatRelative('2026-12-18T10:00:00Z', now, 'en')).toBe('tomorrow');
    expect(formatRelative('2026-12-16T10:00:00Z', now, 'en')).toBe('yesterday');
  });
});
