import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { ScheduleModule as CronModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ZodValidationPipe } from 'nestjs-zod';
import { fileURLToPath } from 'node:url';
import { AccessModule } from './access/access.module.js';
import { ENV_FILES, PWA_DIRECTORY } from './app.model.js';
import { ChatModule } from './chat/chat.module.js';
import { HealthModule } from './health/health.module.js';
import { HermesModule } from './hermes/hermes.module.js';
import { NotifyModule } from './notify/notify.module.js';
import { ScheduleModule } from './schedule/schedule.module.js';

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
    HealthModule,
  ],
  providers: [{ provide: APP_PIPE, useClass: ZodValidationPipe }],
})
export class AppModule {}
