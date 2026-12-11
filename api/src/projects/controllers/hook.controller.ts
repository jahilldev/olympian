import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { HermesPluginGuard } from '../../hermes/hermes.guard.js';
import { InstructionsProposedDto, JobBriefingRequestDto, JobCreatedDto } from '../projects.dto.js';
import type { JobBriefing, JobPlace } from '../projects.model.js';
import { ProjectsService } from '../projects.service.js';

/** What the Olympian plugin says and asks from inside Hermes about a project and its scheduled jobs. */
@Controller('api/projects/hooks')
@UseGuards(HermesPluginGuard)
@ApiExcludeController()
export class ProjectsHookController {
  constructor(private readonly projects: ProjectsService) {}

  @Post('job-briefing')
  @HttpCode(200)
  async jobBriefing(@Body() body: JobBriefingRequestDto): Promise<JobBriefing> {
    return { instructions: await this.projects.jobInstructions(body.jobId) };
  }

  @Post('job-created')
  @HttpCode(200)
  async jobCreated(@Body() body: JobCreatedDto): Promise<JobPlace> {
    return { projectId: await this.projects.placeJobWithSession(body.jobId, body.sessionId) };
  }

  @Post('instructions-proposed')
  @HttpCode(200)
  async instructionsProposed(@Body() body: InstructionsProposedDto): Promise<JobPlace> {
    return { projectId: await this.projects.proposeInstructions(body) };
  }
}
