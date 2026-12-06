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
import {
  ProjectCreateDto,
  ProjectDetailDto,
  ProjectDto,
  ProjectUpdateDto,
} from '../projects.dto.js';
import { ProjectsService } from '../projects.service.js';

@Controller('api/projects')
@UseGuards(AccessGuard)
export class ProjectsAppController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOkResponse({ type: ProjectDto, isArray: true })
  list(): Promise<ProjectDto[]> {
    return this.projects.list();
  }

  @Post()
  @ApiCreatedResponse({ type: ProjectDetailDto })
  create(@Body() body: ProjectCreateDto): Promise<ProjectDetailDto> {
    return this.projects.create(body);
  }

  @Get(':projectId')
  @ApiOkResponse({ type: ProjectDetailDto })
  get(@Param('projectId') projectId: string): Promise<ProjectDetailDto> {
    return this.projects.get(projectId);
  }

  @Patch(':projectId')
  @ApiOkResponse({ type: ProjectDetailDto })
  update(
    @Param('projectId') projectId: string,
    @Body() body: ProjectUpdateDto,
  ): Promise<ProjectDetailDto> {
    return this.projects.update(projectId, body);
  }

  @Delete(':projectId')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@Param('projectId') projectId: string): Promise<void> {
    await this.projects.remove(projectId);
  }
}
