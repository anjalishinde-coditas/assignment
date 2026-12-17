import {
  type ChangeStatusInput,
  type CreateTimelineEntryInput,
  type DeclareIncidentInput,
  type IncidentDetail,
  type IncidentListQuery,
  type UpdateIncidentInput,
} from '@incident/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { incidentsApi } from './incidents-api';

/**
 * Polling keeps screens fresh until the Socket.IO live channel lands in M3;
 * then these intervals go and the socket invalidates the same keys.
 */
const LIST_POLL_MS = 30_000;
const DETAIL_POLL_MS = 10_000;

export const incidentKeys = {
  all: ['incidents'] as const,
  lists: () => [...incidentKeys.all, 'list'] as const,
  list: (filters: IncidentListQuery) => [...incidentKeys.lists(), filters] as const,
  detail: (id: string) => [...incidentKeys.all, 'detail', id] as const,
  timeline: (id: string) => [...incidentKeys.all, 'timeline', id] as const,
};

export function useIncidents(filters: IncidentListQuery) {
  return useQuery({
    queryKey: incidentKeys.list(filters),
    queryFn: ({ signal }) => incidentsApi.list(filters, signal),
    refetchInterval: LIST_POLL_MS,
  });
}

export function useIncident(id: string) {
  return useQuery({
    queryKey: incidentKeys.detail(id),
    queryFn: ({ signal }) => incidentsApi.get(id, signal),
    refetchInterval: DETAIL_POLL_MS,
  });
}

/** Newest entries first; fetchNextPage loads older ones (NFR-4). */
export function useTimeline(id: string) {
  return useInfiniteQuery({
    queryKey: incidentKeys.timeline(id),
    queryFn: ({ pageParam, signal }) => incidentsApi.timeline(id, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    refetchInterval: DETAIL_POLL_MS,
  });
}

/** After any write: store the fresh incident and refetch what it affects. */
function onIncidentChanged(qc: QueryClient, incident: IncidentDetail) {
  qc.setQueryData(incidentKeys.detail(incident.id), incident);
  void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
  void qc.invalidateQueries({ queryKey: incidentKeys.timeline(incident.id) });
}

export function useDeclareIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: DeclareIncidentInput) => incidentsApi.declare(input),
    onSuccess: (incident) => onIncidentChanged(qc, incident),
  });
}

export function useChangeStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangeStatusInput) => incidentsApi.changeStatus(id, input),
    onSuccess: (incident) => onIncidentChanged(qc, incident),
  });
}

export function useUpdateIncident(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateIncidentInput) => incidentsApi.update(id, input),
    onSuccess: (incident) => onIncidentChanged(qc, incident),
  });
}

export function useAddTimelineEntry(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTimelineEntryInput) => incidentsApi.addTimelineEntry(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: incidentKeys.timeline(id) }),
  });
}
