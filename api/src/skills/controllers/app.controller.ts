import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { SkillListQuery } from '../query/skill-list.hermes.js';
import { SkillDto } from '../skills.dto.js';

@Controller('api/skills')
@UseGuards(AccessGuard)
export class SkillsAppController {
  constructor(private readonly skillList: SkillListQuery) {}

  @Get()
  @ApiOkResponse({ type: SkillDto, isArray: true })
  list(): Promise<SkillDto[]> {
    return this.skillList.getInstalled();
  }
}
