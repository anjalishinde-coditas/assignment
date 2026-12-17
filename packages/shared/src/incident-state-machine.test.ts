import { describe, expect, it } from 'vitest';
import { INCIDENT_STATUSES } from './enums';
import { canTransition, isOpenStatus, nextStatuses } from './incident-state-machine';

describe('incident state machine', () => {
  it('moves forward one step at a time', () => {
    expect(canTransition('triage', 'investigating')).toBe(true);
    expect(canTransition('triage', 'resolved')).toBe(false);
    expect(canTransition('resolved', 'postmortem')).toBe(true);
  });

  it('allows Mitigated back to Investigating, and nothing else backwards', () => {
    expect(canTransition('mitigated', 'investigating')).toBe(true);
    expect(canTransition('resolved', 'mitigated')).toBe(false);
    expect(canTransition('investigating', 'triage')).toBe(false);
  });

  it('ends at Closed', () => {
    expect(nextStatuses('closed')).toEqual([]);
  });

  it('never allows staying in the same status', () => {
    for (const s of INCIDENT_STATUSES) expect(canTransition(s, s)).toBe(false);
  });

  it('treats Triage to Mitigated as open', () => {
    expect(isOpenStatus('mitigated')).toBe(true);
    expect(isOpenStatus('resolved')).toBe(false);
  });
});
