import { createZodDto } from 'nestjs-zod';
import { healthSchema, loadSchema, systemSchema } from './health.schema.js';

export class HealthDto extends createZodDto(healthSchema) {}

export class LoadDto extends createZodDto(loadSchema) {}

export class SystemDto extends createZodDto(systemSchema) {}
