import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_HERMES_API_URL, HERMES_PROFILE } from './hermes.model.js';

@Injectable()
export class HermesConfig {
  constructor(private readonly config: ConfigService) {}

  get apiUrl(): string {
    return (this.config.get<string>('HERMES_API_URL') ?? DEFAULT_HERMES_API_URL).replace(/\/$/, '');
  }

  get apiKey(): string {
    return this.config.get<string>('HERMES_API_KEY') ?? '';
  }

  /** The `hermes` launcher its installer puts in the user's own bin. */
  get command(): string {
    return this.config.get<string>('HERMES_COMMAND') ?? join(homedir(), '.local', 'bin', 'hermes');
  }

  /** The Hermes profile directory: its cron output is read from disk. */
  get home(): string {
    return (
      this.config.get<string>('HERMES_HOME') ??
      join(homedir(), '.hermes', 'profiles', HERMES_PROFILE)
    );
  }
}
