import { createZodDto } from 'nestjs-zod';
import { activitySchema, jobToolSchema } from './activity.schema.js';

export class ActivityDto extends createZodDto(activitySchema) {}

export class JobToolDto extends createZodDto(jobToolSchema) {}
