import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { REPLY_STATS_FILE } from './usage.model.js';

@Injectable()
export class UsageConfig {
  constructor(private readonly config: ConfigService) {}

  get statsFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), REPLY_STATS_FILE);
  }
}
