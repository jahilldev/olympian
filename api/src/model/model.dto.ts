import { createZodDto } from 'nestjs-zod';
import {
  cloudCreditSchema,
  cloudKeySchema,
  cloudModelIdSchema,
  cloudModelSchema,
  cloudSearchSchema,
  modelOverviewSchema,
} from './model.schema.js';

export class ModelOverviewDto extends createZodDto(modelOverviewSchema) {}

export class CloudModelDto extends createZodDto(cloudModelSchema) {}

export class CloudKeyDto extends createZodDto(cloudKeySchema) {}

export class CloudSearchDto extends createZodDto(cloudSearchSchema) {}

export class CloudModelIdDto extends createZodDto(cloudModelIdSchema) {}

export class CloudCreditDto extends createZodDto(cloudCreditSchema) {}
