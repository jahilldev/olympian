import { createZodDto } from 'nestjs-zod';
import { skillSchema } from './skills.schema.js';

export class SkillDto extends createZodDto(skillSchema) {}
