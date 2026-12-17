import { type IncidentStatus, type Severity } from './enums';

/**
 * Allowed status moves (M2). Forward one step at a time, plus Mitigated back to
 * Investigating when the fix does not hold. The API and web app both read this map.
 */
const TRANSITIONS: Record<IncidentStatus, readonly IncidentStatus[]> = {
  triage: ['investigating'],
  investigating: ['mitigated'],
  mitigated: ['resolved', 'investigating'],
  resolved: ['postmortem'],
  postmortem: ['closed'],
  closed: [],
};

export function nextStatuses(from: IncidentStatus): readonly IncidentStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: IncidentStatus, to: IncidentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Statuses that count as an open incident on the dashboard. */
export const OPEN_STATUSES = [
  'triage',
  'investigating',
  'mitigated',
] as const satisfies readonly IncidentStatus[];

export function isOpenStatus(status: IncidentStatus): boolean {
  return (OPEN_STATUSES as readonly IncidentStatus[]).includes(status);
}

/**
 * Minutes between status updates per severity (FR-4.2). Becomes a workspace
 * setting in M1; null means no update reminders.
 */
export const UPDATE_CADENCE_MINUTES: Record<Severity, number | null> = {
  SEV1: 30,
  SEV2: 60,
  SEV3: null,
  SEV4: null,
};
