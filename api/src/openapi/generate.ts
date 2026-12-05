import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { API_TITLE } from '../app.model.js';
import { AppModule } from '../app.module.js';

/** Writes the API's OpenAPI document, from which the PWA's typed client is generated. */
async function generate(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  const document = cleanupOpenApiDoc(
    SwaggerModule.createDocument(app, new DocumentBuilder().setTitle(API_TITLE).build()),
  );
  // Written beside the source, not the build, so it is committed and the PWA reads one place.
  const schemaFile = fileURLToPath(new URL('../../src/openapi/schema.json', import.meta.url));

  await writeFile(schemaFile, `${JSON.stringify(document, null, 2)}\n`);
  await app.close();
}

void generate();
