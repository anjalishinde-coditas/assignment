import { Module } from '@nestjs/common';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';
import { TimelineController } from './timeline.controller';
import { TimelineService } from './timeline.service';

@Module({
  controllers: [IncidentsController, TimelineController],
  providers: [IncidentsService, TimelineService],
})
export class IncidentsModule {}
