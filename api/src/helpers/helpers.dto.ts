import { createZodDto } from 'nestjs-zod';
import { helperSchema, helperStartedSchema, helperStoppedSchema } from './helpers.schema.js';

export class HelperStartedDto extends createZodDto(helperStartedSchema) {}

export class HelperStoppedDto extends createZodDto(helperStoppedSchema) {}

export class HelperDto extends createZodDto(helperSchema) {}
