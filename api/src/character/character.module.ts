import { Module } from '@nestjs/common';
import { CharacterConfig } from './character.config.js';
import { CharacterService } from './character.service.js';
import { CharacterAppController } from './controllers/app.controller.js';

@Module({
  controllers: [CharacterAppController],
  providers: [CharacterConfig, CharacterService],
})
export class CharacterModule {}
