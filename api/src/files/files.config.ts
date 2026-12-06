import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import {
  DEFAULT_WORKSPACE_DIR,
  FILE_ORIGINS_FILE,
  LOCAL_TERMINAL_BACKEND,
  SANDBOX_WORKSPACE,
} from './files.model.js';
import { expandHome } from './files.utility.js';

@Injectable()
export class FilesConfig {
  constructor(private readonly config: ConfigService) {}

  /** The directory the assistant's sandbox sees as /workspace. */
  get workspace(): string {
    return expandHome(this.config.get<string>('WORKSPACE_DIR') ?? DEFAULT_WORKSPACE_DIR);
  }

  /** The workspace's path as the assistant names it in a message or a command. */
  get agentRoot(): string {
    return this.config.get<string>('TERMINAL_BACKEND') === LOCAL_TERMINAL_BACKEND
      ? this.workspace
      : SANDBOX_WORKSPACE;
  }

  get originsFile(): string {
    return join(
      resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR),
      FILE_ORIGINS_FILE,
    );
  }
}
