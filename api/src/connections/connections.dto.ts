import { createZodDto } from 'nestjs-zod';
import { connectionCreateSchema, connectionSchema } from './connections.schema.js';

export class ConnectionDto extends createZodDto(connectionSchema) {}

export class ConnectionCreateDto extends createZodDto(connectionCreateSchema) {}
