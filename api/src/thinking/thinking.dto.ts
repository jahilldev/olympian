import { createZodDto } from 'nestjs-zod';
import { thinkingSettingsSchema } from './thinking.schema.js';

export class ThinkingSettingsDto extends createZodDto(thinkingSettingsSchema) {}
