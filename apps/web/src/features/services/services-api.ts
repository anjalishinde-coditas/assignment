import { serviceListSchema } from '@incident/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';

export const serviceKeys = {
  all: ['services'] as const,
};

/** Service catalogue (FR-1.4). Changes rarely, so cache it for 5 minutes. */
export function useServices() {
  return useQuery({
    queryKey: serviceKeys.all,
    queryFn: ({ signal }) => apiRequest('/services', { schema: serviceListSchema, signal }),
    staleTime: 5 * 60_000,
  });
}
