import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DEFAULT_HOST, DEFAULT_PORT, REQUEST_BODY_LIMIT } from './app.model.js';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? DEFAULT_PORT);
  const host = config.get<string>('HOST') ?? DEFAULT_HOST;

  app.useBodyParser('json', { limit: REQUEST_BODY_LIMIT });
  app.enableShutdownHooks();

  await app.listen(port, host);

  Logger.log(`Achilles listening on http://${host}:${port}`, 'Bootstrap');
}

void bootstrap();
