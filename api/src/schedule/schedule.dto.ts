import { createZodDto } from 'nestjs-zod';
import {
  jobCreateSchema,
  jobRunSchema,
  jobSchema,
  jobUpdateSchema,
  watchCreateSchema,
} from './schedule.schema.js';

export class JobCreateDto extends createZodDto(jobCreateSchema) {}

export class JobUpdateDto extends createZodDto(jobUpdateSchema) {}

export class JobDto extends createZodDto(jobSchema) {}

export class JobRunDto extends createZodDto(jobRunSchema) {}

export class WatchCreateDto extends createZodDto(watchCreateSchema) {}
