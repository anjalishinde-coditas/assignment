/** Any Zod schema from @incident/shared (typed structurally, so the app needs no zod dependency). */
interface Schema<T> {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
}

/** Base path of the API. The dev server proxies /api to the NestJS app. */
export const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

export interface FieldIssue {
  path: string;
  message: string;
}

/** Any failed API call. `issues` holds per-field messages from a 400. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly issues: FieldIssue[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions<T> {
  /** Schema from @incident/shared; every response is checked against it. */
  schema: Schema<T>;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | undefined>;
  signal?: AbortSignal;
}

function errorFrom(status: number, body: unknown): ApiError {
  const data = (body ?? {}) as { message?: unknown; issues?: FieldIssue[] };
  const message =
    typeof data.message === 'string'
      ? data.message
      : status === 0
        ? 'Cannot reach the server'
        : `Request failed (HTTP ${status})`;
  return new ApiError(message, status, Array.isArray(data.issues) ? data.issues : []);
}

/** The one place the web app talks to the API. */
export async function apiRequest<T>(
  path: string,
  { schema, method = 'GET', body, query, signal }: RequestOptions<T>,
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) url.searchParams.set(key, value);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      signal,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw errorFrom(0, null);
  }

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw errorFrom(res.status, data);

  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError('Unexpected response from the server', res.status);
  return parsed.data;
}

/** Field name → first message, for showing 400 errors next to form fields. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  return Object.fromEntries(error.issues.map((i) => [i.path, i.message]));
}
