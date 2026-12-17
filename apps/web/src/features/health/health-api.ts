import { healthResponseSchema, type HealthResponse } from '@incident/shared';
import { useQuery } from '@tanstack/react-query';
import { API_BASE } from '@/lib/api-client';

/** A degraded API answers 503 with a valid body, so parse before checking ok. */
async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`, { credentials: 'include' });
  const body: unknown = await res.json().catch(() => null);
  const parsed = healthResponseSchema.safeParse(body);
  if (!parsed.success) throw new Error(`Health check failed (HTTP ${res.status})`);
  return parsed.data;
}

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: fetchHealth, refetchInterval: 30_000 });
}
