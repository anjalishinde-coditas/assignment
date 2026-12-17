import { z } from 'zod';
import { incidentStatusSchema, serviceStatusSchema, severitySchema } from '../enums';

const isoDate = z.string().datetime();

/** A service as affected by one incident, with its status during the incident (FR-3.2). */
export const affectedServiceSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  status: serviceStatusSchema,
});
export type AffectedService = z.infer<typeof affectedServiceSchema>;

/** One row of the open-incidents dashboard (FR-3.3). */
export const incidentSummarySchema = z.object({
  id: z.string().uuid(),
  number: z.number().int().positive(),
  title: z.string(),
  severity: severitySchema,
  status: incidentStatusSchema,
  isPrivate: z.boolean(),
  services: z.array(affectedServiceSchema),
  declaredAt: isoDate,
  nextUpdateDueAt: isoDate.nullable(),
});
export type IncidentSummary = z.infer<typeof incidentSummarySchema>;

export const incidentListSchema = z.array(incidentSummarySchema);

/** The live incident page (FR-3.1) with key timestamps (FR-6.4). */
export const incidentDetailSchema = incidentSummarySchema.extend({
  summary: z.string().nullable(),
  customerImpact: z.string().nullable(),
  currentHypothesis: z.string().nullable(),
  mitigatedAt: isoDate.nullable(),
  resolvedAt: isoDate.nullable(),
});
export type IncidentDetail = z.infer<typeof incidentDetailSchema>;

/** Filters for GET /incidents. Values arrive as query-string text. */
export const incidentListQuerySchema = z.object({
  severity: severitySchema.optional(),
  status: incidentStatusSchema.optional(),
  serviceId: z.string().uuid().optional(),
  /** Default true: only Triage, Investigating and Mitigated. */
  open: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v !== 'false'),
});
export type IncidentListQuery = z.input<typeof incidentListQuerySchema>;

/** POST /incidents (FR-1.1). */
export const declareIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Give the incident a short title').max(200),
  severity: severitySchema,
  serviceIds: z.array(z.string().uuid()).min(1, 'Pick at least one affected service'),
  isPrivate: z.boolean().default(false),
});
export type DeclareIncidentInput = z.input<typeof declareIncidentSchema>;

/** POST /incidents/:id/status. Allowed moves come from the state machine. */
export const changeStatusSchema = z.object({ status: incidentStatusSchema });
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;

/** PATCH /incidents/:id: the editable text fields on the incident page. */
export const updateIncidentSchema = z
  .object({
    summary: z.string().trim().max(5000).nullable(),
    customerImpact: z.string().trim().max(2000).nullable(),
    currentHypothesis: z.string().trim().max(2000).nullable(),
  })
  .partial();
export type UpdateIncidentInput = z.infer<typeof updateIncidentSchema>;
