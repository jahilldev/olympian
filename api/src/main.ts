import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { DEFAULT_HOST, DEFAULT_PORT } from './app.model.js';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? DEFAULT_PORT);
  const host = config.get<string>('HOST') ?? DEFAULT_HOST;

  app.enableShutdownHooks();

  await app.listen(port, host);

  Logger.log(`Achilles listening on http://${host}:${port}`, 'Bootstrap');
}

void bootstrap();
