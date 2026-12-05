import { createZodDto } from 'nestjs-zod';
import {
  messageSendSchema,
  sessionCreateSchema,
  sessionDetailSchema,
  sessionRenameSchema,
  sessionSchema,
} from './chat.schema.js';

export class SessionCreateDto extends createZodDto(sessionCreateSchema) {}

export class SessionRenameDto extends createZodDto(sessionRenameSchema) {}

export class MessageSendDto extends createZodDto(messageSendSchema) {}

export class SessionDto extends createZodDto(sessionSchema) {}

export class SessionDetailDto extends createZodDto(sessionDetailSchema) {}
