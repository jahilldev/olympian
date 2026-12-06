import { createZodDto } from 'nestjs-zod';
import { inboxSchema } from './inbox.schema.js';

export class InboxDto extends createZodDto(inboxSchema) {}
