import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { FileEntryDto } from '../../files/files.dto.js';
import { JobCreateDto, JobDto, JobRunDto, JobUpdateDto, WatchCreateDto } from '../schedule.dto.js';
import { ScheduleService } from '../schedule.service.js';

@Controller('api/schedule/jobs')
@UseGuards(AccessGuard)
export class ScheduleAppController {
  constructor(private readonly schedule: ScheduleService) {}

  @Get()
  @ApiOkResponse({ type: JobDto, isArray: true })
  list(): Promise<JobDto[]> {
    return this.schedule.listJobs();
  }

  @Post()
  @ApiCreatedResponse({ type: JobDto })
  create(@Body() body: JobCreateDto): Promise<JobDto> {
    return this.schedule.createJob(body);
  }

  @Post('watch')
  @ApiCreatedResponse({ type: JobDto })
  createWatch(@Body() body: WatchCreateDto): Promise<JobDto> {
    return this.schedule.createWatch(body);
  }

  @Patch(':jobId')
  @ApiOkResponse({ type: JobDto })
  update(@Param('jobId') jobId: string, @Body() body: JobUpdateDto): Promise<JobDto> {
    return this.schedule.updateJob(jobId, body);
  }

  @Delete(':jobId')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@Param('jobId') jobId: string): Promise<void> {
    await this.schedule.deleteJob(jobId);
  }

  @Post(':jobId/pause')
  @HttpCode(200)
  @ApiOkResponse({ type: JobDto })
  pause(@Param('jobId') jobId: string): Promise<JobDto> {
    return this.schedule.pauseJob(jobId);
  }

  @Post(':jobId/resume')
  @HttpCode(200)
  @ApiOkResponse({ type: JobDto })
  resume(@Param('jobId') jobId: string): Promise<JobDto> {
    return this.schedule.resumeJob(jobId);
  }

  @Post(':jobId/run')
  @HttpCode(200)
  @ApiOkResponse({ type: JobDto })
  runNow(@Param('jobId') jobId: string): Promise<JobDto> {
    return this.schedule.runJobNow(jobId);
  }

  @Get(':jobId/runs')
  @ApiOkResponse({ type: JobRunDto, isArray: true })
  runs(@Param('jobId') jobId: string): Promise<JobRunDto[]> {
    return this.schedule.listRuns(jobId);
  }

  @Post(':jobId/runs/:ranAt/file')
  @ApiCreatedResponse({ type: FileEntryDto })
  keepRun(@Param('jobId') jobId: string, @Param('ranAt') ranAt: string): Promise<FileEntryDto> {
    return this.schedule.keepRun(jobId, ranAt);
  }
}
