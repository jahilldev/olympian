import { createZodDto } from 'nestjs-zod';
import { activitySchema } from './activity.schema.js';

export class ActivityDto extends createZodDto(activitySchema) {}
