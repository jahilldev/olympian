import { createZodDto } from 'nestjs-zod';
import { pushKeySchema, pushSubscriptionSchema, pushUnsubscribeSchema } from './notify.schema.js';

export class PushSubscriptionDto extends createZodDto(pushSubscriptionSchema) {}

export class PushUnsubscribeDto extends createZodDto(pushUnsubscribeSchema) {}

export class PushKeyDto extends createZodDto(pushKeySchema) {}
