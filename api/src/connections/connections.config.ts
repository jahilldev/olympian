import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { APPLY_SCRIPT, CONNECTIONS_FILE, DEFAULT_GATEWAY_UNIT } from './connections.model.js';

@Injectable()
export class ConnectionsConfig {
  constructor(private readonly config: ConfigService) {}

  get connectionsFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), CONNECTIONS_FILE);
  }

  get applyScript(): string {
    return resolve(this.config.get<string>('CONNECTIONS_APPLY_SCRIPT') ?? APPLY_SCRIPT);
  }

  /** The user service that runs the Hermes gateway, restarted to take up a change. */
  get gatewayUnit(): string {
    return this.config.get<string>('HERMES_GATEWAY_UNIT') ?? DEFAULT_GATEWAY_UNIT;
  }
}
