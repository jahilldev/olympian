import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { ScheduleModule as CronModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ZodValidationPipe } from 'nestjs-zod';
import { fileURLToPath } from 'node:url';
import { AccessModule } from './access/access.module.js';
import { ActivityModule } from './activity/activity.module.js';
import { ENV_FILES, PWA_DIRECTORY } from './app.model.js';
import { CharacterModule } from './character/character.module.js';
import { ChatModule } from './chat/chat.module.js';
import { ConnectionsModule } from './connections/connections.module.js';
import { FilesModule } from './files/files.module.js';
import { FlowsModule } from './flows/flows.module.js';
import { HealthModule } from './health/health.module.js';
import { HermesModule } from './hermes/hermes.module.js';
import { ImagesModule } from './images/images.module.js';
import { InboxModule } from './inbox/inbox.module.js';
import { MemoryModule } from './memory/memory.module.js';
import { ModelModule } from './model/model.module.js';
import { NotifyModule } from './notify/notify.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { ScheduleModule } from './schedule/schedule.module.js';
import { SkillsModule } from './skills/skills.module.js';
import { ThinkingModule } from './thinking/thinking.module.js';
import { VoiceModule } from './voice/voice.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ENV_FILES }),
    CronModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: fileURLToPath(new URL(PWA_DIRECTORY, import.meta.url)),
      exclude: ['/api/{*path}'],
    }),
    AccessModule,
    HermesModule,
    NotifyModule,
    ChatModule,
    ScheduleModule,
    FlowsModule,
    HealthModule,
    FilesModule,
    ImagesModule,
    ProjectsModule,
    ActivityModule,
    InboxModule,
    MemoryModule,
    ModelModule,
    SkillsModule,
    ThinkingModule,
    CharacterModule,
    ConnectionsModule,
    VoiceModule,
  ],
  providers: [{ provide: APP_PIPE, useClass: ZodValidationPipe }],
})
export class AppModule {}
