import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { SystemDto } from '../health.dto.js';
import { HealthService } from '../health.service.js';

@Controller('api/health/system')
@UseGuards(AccessGuard)
export class HealthAppController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOkResponse({ type: SystemDto })
  system(): Promise<SystemDto> {
    return this.health.system();
  }
}
