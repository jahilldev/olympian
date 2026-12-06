import { createZodDto } from 'nestjs-zod';
import {
  connectionCreateSchema,
  connectionSchema,
  connectionSuggestionSchema,
  connectionUpdateSchema,
  signInRedirectSchema,
  signInSchema,
  signInStartSchema,
  toolUseSchema,
} from './connections.schema.js';

export class ConnectionDto extends createZodDto(connectionSchema) {}

export class ConnectionCreateDto extends createZodDto(connectionCreateSchema) {}

export class ConnectionUpdateDto extends createZodDto(connectionUpdateSchema) {}

export class ConnectionSuggestionDto extends createZodDto(connectionSuggestionSchema) {}

export class SignInStartDto extends createZodDto(signInStartSchema) {}

export class SignInDto extends createZodDto(signInSchema) {}

export class SignInRedirectDto extends createZodDto(signInRedirectSchema) {}

export class ToolUseDto extends createZodDto(toolUseSchema) {}
