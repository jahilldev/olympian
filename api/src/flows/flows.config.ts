import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { FLOWS_FILE, FLOW_RUNS_FILE } from './flows.model.js';

@Injectable()
export class FlowsConfig {
  constructor(private readonly config: ConfigService) {}

  get flowsFile(): string {
    return join(this.dataDirectory, FLOWS_FILE);
  }

  get runsFile(): string {
    return join(this.dataDirectory, FLOW_RUNS_FILE);
  }

  private get dataDirectory(): string {
    return resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR);
  }
}
