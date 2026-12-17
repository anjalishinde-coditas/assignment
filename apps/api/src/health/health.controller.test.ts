import { healthResponseSchema } from '@incident/shared';
import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { HealthController } from './health.controller';

function setup(queryRaw: () => Promise<unknown>) {
  const prisma = { $queryRaw: vi.fn(queryRaw) } as unknown as PrismaService;
  const res = { status: vi.fn() } as unknown as Response;
  return { controller: new HealthController(prisma), res };
}

describe('HealthController', () => {
  it('returns ok and 200 when the database answers', async () => {
    const { controller, res } = setup(() => Promise.resolve([{ '?column?': 1 }]));
    const body = await controller.check(res);

    expect(healthResponseSchema.parse(body)).toMatchObject({ status: 'ok', database: 'up' });
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('returns degraded and 503 when the database is down', async () => {
    const { controller, res } = setup(() => Promise.reject(new Error('connection refused')));
    const body = await controller.check(res);

    expect(body).toMatchObject({ status: 'degraded', database: 'down' });
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
