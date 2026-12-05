import { createZodDto } from 'nestjs-zod';
import { healthSchema } from './health.schema.js';

export class HealthDto extends createZodDto(healthSchema) {}
