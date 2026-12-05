import { createZodDto } from 'nestjs-zod';
import { memorySchema, memoryUpdateSchema } from './memory.schema.js';

export class MemoryDto extends createZodDto(memorySchema) {}

export class MemoryUpdateDto extends createZodDto(memoryUpdateSchema) {}
