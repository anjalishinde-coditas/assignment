import {
  incidentDetailSchema,
  incidentListSchema,
  timelineEntrySchema,
  timelinePageSchema,
  type ChangeStatusInput,
  type CreateTimelineEntryInput,
  type DeclareIncidentInput,
  type IncidentListQuery,
  type UpdateIncidentInput,
} from '@incident/shared';
import { apiRequest } from '@/lib/api-client';

/** Typed calls to /api/incidents. Components use the hooks in incidents-queries.ts. */
export const incidentsApi = {
  list: (filters: IncidentListQuery, signal?: AbortSignal) =>
    apiRequest('/incidents', {
      schema: incidentListSchema,
      query: filters,
      signal,
    }),

  get: (id: string, signal?: AbortSignal) =>
    apiRequest(`/incidents/${id}`, { schema: incidentDetailSchema, signal }),

  declare: (input: DeclareIncidentInput) =>
    apiRequest('/incidents', { schema: incidentDetailSchema, method: 'POST', body: input }),

  update: (id: string, input: UpdateIncidentInput) =>
    apiRequest(`/incidents/${id}`, { schema: incidentDetailSchema, method: 'PATCH', body: input }),

  changeStatus: (id: string, input: ChangeStatusInput) =>
    apiRequest(`/incidents/${id}/status`, {
      schema: incidentDetailSchema,
      method: 'POST',
      body: input,
    }),

  timeline: (id: string, cursor?: string, signal?: AbortSignal) =>
    apiRequest(`/incidents/${id}/timeline`, {
      schema: timelinePageSchema,
      query: { cursor },
      signal,
    }),

  addTimelineEntry: (id: string, input: CreateTimelineEntryInput) =>
    apiRequest(`/incidents/${id}/timeline`, {
      schema: timelineEntrySchema,
      method: 'POST',
      body: input,
    }),
};
