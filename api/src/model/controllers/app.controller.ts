import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { ModelOverviewDto } from '../model.dto.js';
import { ModelService } from '../model.service.js';

@Controller('api/model')
@UseGuards(AccessGuard)
export class ModelAppController {
  constructor(private readonly model: ModelService) {}

  @Get()
  @ApiOkResponse({ type: ModelOverviewDto })
  overview(): Promise<ModelOverviewDto> {
    return this.model.overview();
  }
}
