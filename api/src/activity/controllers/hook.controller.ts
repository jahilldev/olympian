import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { HermesPluginGuard } from '../../hermes/hermes.guard.js';
import { JobToolDto } from '../activity.dto.js';
import { ActivityService } from '../activity.service.js';

/** What the Achilles plugin reports from inside Hermes, where scheduled tasks run. */
@Controller('api/activity/hooks')
@UseGuards(HermesPluginGuard)
@ApiExcludeController()
export class ActivityHookController {
  constructor(private readonly activity: ActivityService) {}

  @Post('job-tool')
  @HttpCode(204)
  async jobTool(@Body() body: JobToolDto): Promise<void> {
    await this.activity.noteJobTool(body);
  }
}
