import { createZodDto } from 'nestjs-zod';
import {
  connectionCreateSchema,
  connectionSchema,
  connectionSuggestionSchema,
  connectionUpdateSchema,
} from './connections.schema.js';

export class ConnectionDto extends createZodDto(connectionSchema) {}

export class ConnectionCreateDto extends createZodDto(connectionCreateSchema) {}

export class ConnectionUpdateDto extends createZodDto(connectionUpdateSchema) {}

export class ConnectionSuggestionDto extends createZodDto(connectionSuggestionSchema) {}
