import { createZodDto } from 'nestjs-zod';
import {
  instructionsProposedSchema,
  jobBriefingRequestSchema,
  jobCreatedSchema,
  projectCreateSchema,
  projectDetailSchema,
  projectSchema,
  projectUpdateSchema,
} from './projects.schema.js';

export class ProjectCreateDto extends createZodDto(projectCreateSchema) {}

export class ProjectUpdateDto extends createZodDto(projectUpdateSchema) {}

export class JobBriefingRequestDto extends createZodDto(jobBriefingRequestSchema) {}

export class JobCreatedDto extends createZodDto(jobCreatedSchema) {}

export class InstructionsProposedDto extends createZodDto(instructionsProposedSchema) {}

export class ProjectDto extends createZodDto(projectSchema) {}

export class ProjectDetailDto extends createZodDto(projectDetailSchema) {}
