import { createZodDto } from 'nestjs-zod';
import { modelOverviewSchema } from './model.schema.js';

export class ModelOverviewDto extends createZodDto(modelOverviewSchema) {}
