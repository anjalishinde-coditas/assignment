import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import {
  createTimelineEntrySchema,
  timelineQuerySchema,
  type CreateTimelineEntryInput,
  type TimelineEntry,
  type TimelinePage,
} from '@incident/shared';
import { type z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TimelineService } from './timeline.service';

@Controller('incidents/:id/timeline')
export class TimelineController {
  constructor(private readonly timeline: TimelineService) {}

  @Get()
  list(
    @Param('id', ParseUUIDPipe) id: string,
    @Query(new ZodValidationPipe(timelineQuerySchema)) query: z.output<typeof timelineQuerySchema>,
  ): Promise<TimelinePage> {
    return this.timeline.list(id, query.cursor);
  }

  @Post()
  create(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(createTimelineEntrySchema)) body: CreateTimelineEntryInput,
  ): Promise<TimelineEntry> {
    return this.timeline.create(id, body);
  }
}
