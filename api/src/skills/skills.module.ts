import { Module } from '@nestjs/common';
import { SkillsAppController } from './controllers/app.controller.js';
import { SkillListQuery } from './query/skill-list.hermes.js';

@Module({ controllers: [SkillsAppController], providers: [SkillListQuery] })
export class SkillsModule {}
