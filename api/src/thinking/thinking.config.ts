import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { DEFAULT_GATEWAY_UNIT } from '../connections/connections.model.js';
import { APPLY_THINKING_SCRIPT, THINKING_FILE } from './thinking.model.js';

@Injectable()
export class ThinkingConfig {
  constructor(private readonly config: ConfigService) {}

  get thinkingFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), THINKING_FILE);
  }

  get applyScript(): string {
    return resolve(this.config.get<string>('THINKING_APPLY_SCRIPT') ?? APPLY_THINKING_SCRIPT);
  }

  /** The user service that runs the Hermes gateway, restarted to take up a change. */
  get gatewayUnit(): string {
    return this.config.get<string>('HERMES_GATEWAY_UNIT') ?? DEFAULT_GATEWAY_UNIT;
  }
}
