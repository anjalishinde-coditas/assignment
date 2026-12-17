import { Controller, Get } from '@nestjs/common';
import { type Service } from '@incident/shared';
import { ServicesService } from './services.service';

@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  /** Service catalogue, for the declare form and dashboard filters (FR-1.4). */
  @Get()
  list(): Promise<Service[]> {
    return this.services.list();
  }
}
