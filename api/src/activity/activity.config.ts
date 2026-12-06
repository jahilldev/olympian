import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { ACTIVITY_FILE } from './activity.model.js';

@Injectable()
export class ActivityConfig {
  constructor(private readonly config: ConfigService) {}

  get activityFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), ACTIVITY_FILE);
  }
}
