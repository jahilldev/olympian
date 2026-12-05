import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { LoadDto, SystemDto } from '../health.dto.js';
import { HealthService } from '../health.service.js';

@Controller('api/health')
@UseGuards(AccessGuard)
export class HealthAppController {
  constructor(private readonly health: HealthService) {}

  @Get('load')
  @ApiOkResponse({ type: LoadDto })
  load(): Promise<LoadDto> {
    return this.health.load();
  }

  @Get('system')
  @ApiOkResponse({ type: SystemDto })
  system(): Promise<SystemDto> {
    return this.health.system();
  }
}
