import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { RUN_SESSIONS_FILE } from './schedule.model.js';

@Injectable()
export class ScheduleConfig {
  constructor(private readonly config: ConfigService) {}

  get runSessionsFile(): string {
    return join(
      resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR),
      RUN_SESSIONS_FILE,
    );
  }
}
