import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { CHARACTER_FILE, SHIPPED_CHARACTER_FILE } from './character.model.js';

@Injectable()
export class CharacterConfig {
  constructor(private readonly config: ConfigService) {}

  /** A character changed in the app. `setup.sh` installs this one, when it exists, over the shipped one. */
  get changedFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), CHARACTER_FILE);
  }

  get shippedFile(): string {
    return resolve(this.config.get<string>('SHIPPED_CHARACTER_FILE') ?? SHIPPED_CHARACTER_FILE);
  }
}
