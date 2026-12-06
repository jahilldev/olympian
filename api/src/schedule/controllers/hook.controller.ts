import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { HermesPluginGuard } from '../../hermes/hermes.guard.js';
import { RunStartedDto } from '../schedule.dto.js';
import { ScheduleService } from '../schedule.service.js';

/** What the Achilles plugin says from inside Hermes as a scheduled job's run begins. */
@Controller('api/schedule/hooks')
@UseGuards(HermesPluginGuard)
@ApiExcludeController()
export class ScheduleHookController {
  constructor(private readonly schedule: ScheduleService) {}

  @Post('run-started')
  @HttpCode(204)
  runStarted(@Body() body: RunStartedDto): Promise<void> {
    return this.schedule.noteRunStarted(body);
  }
}
