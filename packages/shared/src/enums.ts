import { z } from 'zod';

/** Incident severity, SEV1 is the most severe. */
export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'] as const;
export const severitySchema = z.enum(SEVERITIES);
export type Severity = z.infer<typeof severitySchema>;

/** The 6 incident states. Allowed moves are in incident-state-machine.ts. */
export const INCIDENT_STATUSES = [
  'triage',
  'investigating',
  'mitigated',
  'resolved',
  'postmortem',
  'closed',
] as const;
export const incidentStatusSchema = z.enum(INCIDENT_STATUSES);
export type IncidentStatus = z.infer<typeof incidentStatusSchema>;

/** Workspace-wide permission level of a user (NFR-5). */
export const PERMISSIONS = ['admin', 'member', 'viewer'] as const;
export const permissionSchema = z.enum(PERMISSIONS);
export type Permission = z.infer<typeof permissionSchema>;

/** Role a user holds on one incident (FR-2.1). */
export const INCIDENT_ROLES = [
  'ic',
  'tech_lead',
  'responder',
  'comms_lead',
  'scribe',
  'stakeholder',
] as const;
export const incidentRoleSchema = z.enum(INCIDENT_ROLES);
export type IncidentRole = z.infer<typeof incidentRoleSchema>;

/** Status of a service in the catalogue (FR-3.2). */
export const SERVICE_STATUSES = [
  'operational',
  'degraded',
  'partial_outage',
  'major_outage',
] as const;
export const serviceStatusSchema = z.enum(SERVICE_STATUSES);
export type ServiceStatus = z.infer<typeof serviceStatusSchema>;
