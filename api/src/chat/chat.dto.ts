import { createZodDto } from 'nestjs-zod';
import {
  approvalSchema,
  messageSendSchema,
  rewindSchema,
  searchHitSchema,
  searchQuerySchema,
  sessionCreateSchema,
  sessionDetailSchema,
  sessionUpdateSchema,
  steerSchema,
  compactSchema,
  runningSchema,
  sessionSchema,
} from './chat.schema.js';

export class SessionCreateDto extends createZodDto(sessionCreateSchema) {}

export class SessionUpdateDto extends createZodDto(sessionUpdateSchema) {}

export class SteerDto extends createZodDto(steerSchema) {}

export class RewindDto extends createZodDto(rewindSchema) {}

export class ApprovalDto extends createZodDto(approvalSchema) {}

export class SearchQueryDto extends createZodDto(searchQuerySchema) {}

export class SearchHitDto extends createZodDto(searchHitSchema) {}

export class MessageSendDto extends createZodDto(messageSendSchema) {}

export class SessionDto extends createZodDto(sessionSchema) {}

export class SessionDetailDto extends createZodDto(sessionDetailSchema) {}

export class RunningDto extends createZodDto(runningSchema) {}

export class CompactDto extends createZodDto(compactSchema) {}
