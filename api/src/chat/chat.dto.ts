import { createZodDto } from 'nestjs-zod';
import {
  messageSendSchema,
  sessionCreateSchema,
  sessionDetailSchema,
  sessionUpdateSchema,
  steerSchema,
  sessionSchema,
} from './chat.schema.js';

export class SessionCreateDto extends createZodDto(sessionCreateSchema) {}

export class SessionUpdateDto extends createZodDto(sessionUpdateSchema) {}

export class SteerDto extends createZodDto(steerSchema) {}

export class MessageSendDto extends createZodDto(messageSendSchema) {}

export class SessionDto extends createZodDto(sessionSchema) {}

export class SessionDetailDto extends createZodDto(sessionDetailSchema) {}
