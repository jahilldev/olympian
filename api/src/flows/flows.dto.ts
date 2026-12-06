import { createZodDto } from 'nestjs-zod';
import { flowCreateSchema, flowRunSchema, flowSchema, flowUpdateSchema } from './flows.schema.js';

export class FlowCreateDto extends createZodDto(flowCreateSchema) {}

export class FlowUpdateDto extends createZodDto(flowUpdateSchema) {}

export class FlowDto extends createZodDto(flowSchema) {}

export class FlowRunDto extends createZodDto(flowRunSchema) {}
