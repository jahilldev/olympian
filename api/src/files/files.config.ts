import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_WORKSPACE_DIR } from './files.model.js';
import { expandHome } from './files.utility.js';

@Injectable()
export class FilesConfig {
  constructor(private readonly config: ConfigService) {}

  /** The directory the assistant's sandbox sees as /workspace. */
  get workspace(): string {
    return expandHome(this.config.get<string>('WORKSPACE_DIR') ?? DEFAULT_WORKSPACE_DIR);
  }
}
