import { describe, expect, it } from 'vitest';
import { INCIDENT_STATUSES, SEVERITIES, type IncidentStatus } from './enums';
import {
  canTransition,
  isOpenStatus,
  nextStatuses,
  OPEN_STATUSES,
  UPDATE_CADENCE_MINUTES,
} from './incident-state-machine';

/** The full set of allowed moves from the plan (M2): forward one step, plus Mitigated → Investigating. */
const ALLOWED: [IncidentStatus, IncidentStatus][] = [
  ['triage', 'investigating'],
  ['investigating', 'mitigated'],
  ['mitigated', 'resolved'],
  ['mitigated', 'investigating'],
  ['resolved', 'postmortem'],
  ['postmortem', 'closed'],
];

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

  it('allows exactly the planned moves and blocks every other pair', () => {
    const allowed = new Set(ALLOWED.map(([from, to]) => `${from}>${to}`));
    for (const from of INCIDENT_STATUSES) {
      for (const to of INCIDENT_STATUSES) {
        expect(canTransition(from, to), `${from} → ${to}`).toBe(allowed.has(`${from}>${to}`));
      }
    }
  });

  it('lists next statuses consistent with canTransition', () => {
    for (const from of INCIDENT_STATUSES) {
      for (const to of nextStatuses(from)) expect(canTransition(from, to)).toBe(true);
    }
    expect(nextStatuses('mitigated')).toEqual(['resolved', 'investigating']);
  });

  it('reaches Closed from Triage by moving forward', () => {
    let status: IncidentStatus = 'triage';
    const path: IncidentStatus[] = [status];
    while (nextStatuses(status).length > 0) {
      status = nextStatuses(status)[0] as IncidentStatus;
      path.push(status);
    }
    expect(path).toEqual([...INCIDENT_STATUSES]);
  });
});

describe('open statuses', () => {
  it('treats Triage, Investigating and Mitigated as open', () => {
    expect([...OPEN_STATUSES]).toEqual(['triage', 'investigating', 'mitigated']);
    for (const s of OPEN_STATUSES) expect(isOpenStatus(s)).toBe(true);
  });

  it('treats Resolved, Postmortem and Closed as not open', () => {
    for (const s of ['resolved', 'postmortem', 'closed'] as const) {
      expect(isOpenStatus(s)).toBe(false);
    }
  });
});

describe('UPDATE_CADENCE_MINUTES (FR-4.2)', () => {
  it('asks for updates every 30 min on SEV1 and 60 min on SEV2', () => {
    expect(UPDATE_CADENCE_MINUTES.SEV1).toBe(30);
    expect(UPDATE_CADENCE_MINUTES.SEV2).toBe(60);
  });

  it('sends no reminders for SEV3 and SEV4', () => {
    expect(UPDATE_CADENCE_MINUTES.SEV3).toBeNull();
    expect(UPDATE_CADENCE_MINUTES.SEV4).toBeNull();
  });

  it('has an entry for every severity', () => {
    expect(Object.keys(UPDATE_CADENCE_MINUTES).sort()).toEqual([...SEVERITIES].sort());
  });
});
