import { createZodDto } from 'nestjs-zod';
import {
  projectCreateSchema,
  projectDetailSchema,
  projectSchema,
  projectUpdateSchema,
} from './projects.schema.js';

export class ProjectCreateDto extends createZodDto(projectCreateSchema) {}

export class ProjectUpdateDto extends createZodDto(projectUpdateSchema) {}

export class ProjectDto extends createZodDto(projectSchema) {}

export class ProjectDetailDto extends createZodDto(projectDetailSchema) {}
