import { createZodDto } from 'nestjs-zod';
import {
  flowCreateSchema,
  flowRunSchema,
  flowSchema,
  flowStartSchema,
  flowUpdateSchema,
  handoverAnswerSchema,
} from './flows.schema.js';

export class FlowCreateDto extends createZodDto(flowCreateSchema) {}

export class FlowUpdateDto extends createZodDto(flowUpdateSchema) {}

export class FlowDto extends createZodDto(flowSchema) {}

export class FlowRunDto extends createZodDto(flowRunSchema) {}

export class FlowStartDto extends createZodDto(flowStartSchema) {}

export class HandoverAnswerDto extends createZodDto(handoverAnswerSchema) {}
