import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { type HealthResponse } from '@incident/shared';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

const VERSION = process.env.APP_VERSION ?? '0.0.0';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Used by the load balancer and the external uptime check. 503 when the database is down. */
  @Get()
  async check(@Res({ passthrough: true }) res: Response): Promise<HealthResponse> {
    const database = await this.prisma.$queryRaw`SELECT 1`
      .then(() => 'up' as const)
      .catch(() => 'down' as const);

    const body: HealthResponse = {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      version: VERSION,
      time: new Date().toISOString(),
    };
    res.status(database === 'up' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    return body;
  }
}
