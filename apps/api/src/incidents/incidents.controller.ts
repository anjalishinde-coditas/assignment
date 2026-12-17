import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  changeStatusSchema,
  declareIncidentSchema,
  incidentListQuerySchema,
  updateIncidentSchema,
  type ChangeStatusInput,
  type IncidentDetail,
  type IncidentSummary,
  type UpdateIncidentInput,
} from '@incident/shared';
import { type z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { IncidentsService } from './incidents.service';

@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  /** Open-incidents dashboard, filterable by severity, status and service (FR-3.3). */
  @Get()
  list(
    @Query(new ZodValidationPipe(incidentListQuerySchema))
    query: z.output<typeof incidentListQuerySchema>,
  ): Promise<IncidentSummary[]> {
    return this.incidents.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<IncidentDetail> {
    return this.incidents.get(id);
  }

  @Post()
  declare(
    @Body(new ZodValidationPipe(declareIncidentSchema))
    body: z.output<typeof declareIncidentSchema>,
  ): Promise<IncidentDetail> {
    return this.incidents.declare(body);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateIncidentSchema)) body: UpdateIncidentInput,
  ): Promise<IncidentDetail> {
    return this.incidents.update(id, body);
  }

  @Post(':id/status')
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(changeStatusSchema)) body: ChangeStatusInput,
  ): Promise<IncidentDetail> {
    return this.incidents.changeStatus(id, body);
  }
}
