import { type IncidentStatus, type ServiceStatus, type Severity } from '@incident/shared';

export const STATUS_LABEL: Record<IncidentStatus, string> = {
  triage: 'Triage',
  investigating: 'Investigating',
  mitigated: 'Mitigated',
  resolved: 'Resolved',
  postmortem: 'Postmortem',
  closed: 'Closed',
};

export const SERVICE_STATUS_LABEL: Record<ServiceStatus, string> = {
  operational: 'Operational',
  degraded: 'Degraded',
  partial_outage: 'Partial outage',
  major_outage: 'Major outage',
};

export const SEVERITY_DESCRIPTION: Record<Severity, string> = {
  SEV1: 'Critical. Many customers blocked',
  SEV2: 'Major. Key feature degraded',
  SEV3: 'Minor. Workaround exists',
  SEV4: 'Low. Little or no impact',
};

/** Incident numbers as people say them: INC-142. */
export function incidentRef(number: number): string {
  return `INC-${number}`;
}
