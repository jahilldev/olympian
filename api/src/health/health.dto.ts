import { createZodDto } from 'nestjs-zod';
import { healthSchema, systemSchema } from './health.schema.js';

export class HealthDto extends createZodDto(healthSchema) {}

export class SystemDto extends createZodDto(systemSchema) {}
