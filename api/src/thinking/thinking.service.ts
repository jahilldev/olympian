import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { ChatService } from '../chat/chat.service.js';
import { parseSchema } from '../common/schema.utility.js';
import { PROFILE_CONFIG_FILE } from '../connections/connections.model.js';
import { HermesConfig } from '../hermes/hermes.config.js';
import { ThinkingConfig } from './thinking.config.js';
import type { ThinkingSettings } from './thinking.model.js';
import { storedThinkingSchema } from './thinking.schema.js';

@Injectable()
export class ThinkingService {
  private readonly logger = new Logger(ThinkingService.name);

  constructor(
    private readonly config: ThinkingConfig,
    private readonly hermesConfig: HermesConfig,
    private readonly chat: ChatService,
  ) {}

  /**
   * How the local model is asked to treat earlier turns' thinking.
   *
   * @returns The setting, off when it has never been changed.
   */
  async settings(): Promise<ThinkingSettings> {
    const fileText = await readFile(this.config.thinkingFile, 'utf8').catch(() => '{}');
    const [storedThinking] = parseSchema(storedThinkingSchema, JSON.parse(fileText));

    return storedThinking ?? { keepEarlierThinking: false };
  }

  /**
   * Keeps the setting and has Hermes take it up. Hermes reads its config when it starts, so
   * this restarts the gateway.
   *
   * @param input The setting to keep.
   * @returns The setting now in force.
   * @throws ConflictException when a reply is being written, which the restart would end.
   */
  async save(input: ThinkingSettings): Promise<ThinkingSettings> {
    if (this.chat.isBusy()) {
      throw new ConflictException('Wait for the reply being written to finish');
    }

    await mkdir(dirname(this.config.thinkingFile), { recursive: true });
    await writeFile(this.config.thinkingFile, JSON.stringify(input, null, 2));
    await promisify(execFile)(process.execPath, [
      this.config.applyScript,
      join(this.hermesConfig.home, PROFILE_CONFIG_FILE),
      this.config.thinkingFile,
    ]);
    await promisify(execFile)('systemctl', ['--user', 'restart', this.config.gatewayUnit]).catch(
      (error: Error) =>
        this.logger.warn(`The gateway did not restart, so the change waits: ${error.message}`),
    );

    return input;
  }
}
