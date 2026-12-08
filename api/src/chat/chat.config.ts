import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { CHAT_MODES_FILE, CONTEXT_ESTIMATES_FILE, UNASKED_CHATS_FILE } from './chat.model.js';

@Injectable()
export class ChatConfig {
  constructor(private readonly config: ConfigService) {}

  get unaskedChatsFile(): string {
    return join(
      resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR),
      UNASKED_CHATS_FILE,
    );
  }

  get chatModesFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), CHAT_MODES_FILE);
  }

  get contextEstimatesFile(): string {
    return join(
      resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR),
      CONTEXT_ESTIMATES_FILE,
    );
  }
}
