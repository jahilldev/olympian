import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module.js';
import { HermesModule } from '../hermes/hermes.module.js';
import { ThinkingAppController } from './controllers/app.controller.js';
import { ThinkingConfig } from './thinking.config.js';
import { ThinkingService } from './thinking.service.js';

@Module({
  imports: [ChatModule, HermesModule],
  controllers: [ThinkingAppController],
  providers: [ThinkingConfig, ThinkingService],
})
export class ThinkingModule {}
