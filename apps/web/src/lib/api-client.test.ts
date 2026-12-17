import { serviceListSchema } from '@incident/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, fieldErrors } from './api-client';

const SERVICES = [
  { id: '22222222-2222-4222-8222-222222222222', name: 'Checkout', status: 'operational' },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  // Tests run in Node: give apiRequest the bits of window it reads.
  vi.stubGlobal('window', { location: { origin: 'http://localhost:5190' } });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('apiRequest', () => {
  it('returns the parsed body on success', async () => {
    fetchMock.mockResolvedValue(jsonResponse(SERVICES));
    await expect(apiRequest('/services', { schema: serviceListSchema })).resolves.toEqual(SERVICES);
  });

  it('calls /api with cookies and drops empty query values', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await apiRequest('/incidents', {
      schema: serviceListSchema,
      query: { severity: 'SEV1', status: undefined, serviceId: '' },
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe('http://localhost:5190/api/incidents?severity=SEV1');
    expect(init).toMatchObject({ method: 'GET', credentials: 'include', body: undefined });
  });

  it('sends a JSON body with its content type', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await apiRequest('/incidents', { schema: serviceListSchema, method: 'POST', body: { a: 1 } });

    const init = fetchMock.mock.calls[0]?.[1];
    expect(init).toMatchObject({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"a":1}',
    });
  });

  it('turns a 400 into an ApiError with the server message and field issues', async () => {
    const issues = [{ path: 'title', message: 'Give the incident a short title' }];
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Validation failed', issues }, 400));

    const error = await apiRequest('/incidents', { schema: serviceListSchema }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: 'Validation failed', status: 400, issues });
  });

  it('shows the 409 message as the server wrote it', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'Cannot move from Triage to Resolved' }, 409),
    );
    await expect(apiRequest('/x', { schema: serviceListSchema })).rejects.toMatchObject({
      message: 'Cannot move from Triage to Resolved',
      status: 409,
      issues: [],
    });
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));
    await expect(apiRequest('/x', { schema: serviceListSchema })).rejects.toMatchObject({
      message: 'Request failed (HTTP 502)',
      status: 502,
    });
  });

  it('reports a network failure as status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(apiRequest('/x', { schema: serviceListSchema })).rejects.toMatchObject({
      message: 'Cannot reach the server',
      status: 0,
    });
  });

  it('passes an abort through untouched, so cancelled queries are not errors', async () => {
    const abort = new DOMException('Aborted', 'AbortError');
    fetchMock.mockRejectedValue(abort);
    await expect(apiRequest('/x', { schema: serviceListSchema })).rejects.toBe(abort);
  });

  it('rejects a response that does not match the shared schema', async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ id: 'not-a-uuid' }]));
    await expect(apiRequest('/services', { schema: serviceListSchema })).rejects.toMatchObject({
      message: 'Unexpected response from the server',
      status: 200,
    });
  });
});

describe('fieldErrors', () => {
  it('maps issues to field → message', () => {
    const error = new ApiError('Validation failed', 400, [
      { path: 'title', message: 'Too short' },
      { path: 'serviceIds', message: 'Pick one' },
    ]);
    expect(fieldErrors(error)).toEqual({ title: 'Too short', serviceIds: 'Pick one' });
  });

  it('is empty for anything that is not an ApiError', () => {
    expect(fieldErrors(new Error('x'))).toEqual({});
    expect(fieldErrors(undefined)).toEqual({});
  });
});
