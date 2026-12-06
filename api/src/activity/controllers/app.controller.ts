import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { ActivityDto } from '../activity.dto.js';
import { ActivityService } from '../activity.service.js';

@Controller('api/activity')
@UseGuards(AccessGuard)
export class ActivityAppController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  @ApiOkResponse({ type: ActivityDto })
  read(): Promise<ActivityDto> {
    return this.activity.read();
  }
}
