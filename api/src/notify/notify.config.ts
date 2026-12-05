import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { DEFAULT_VAPID_SUBJECT, SUBSCRIPTIONS_FILE } from './notify.model.js';

@Injectable()
export class NotifyConfig {
  constructor(private readonly config: ConfigService) {}

  get publicKey(): string {
    return this.config.get<string>('VAPID_PUBLIC_KEY') ?? '';
  }

  get privateKey(): string {
    return this.config.get<string>('VAPID_PRIVATE_KEY') ?? '';
  }

  get subject(): string {
    return this.config.get<string>('VAPID_SUBJECT') ?? DEFAULT_VAPID_SUBJECT;
  }

  get subscriptionsFile(): string {
    return join(
      resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR),
      SUBSCRIPTIONS_FILE,
    );
  }
}
