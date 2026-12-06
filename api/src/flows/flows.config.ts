import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import {
  DEFAULT_GITHUB_API_URL,
  FLOWS_FILE,
  FLOW_RUNS_FILE,
  SEEN_RELEASES_FILE,
} from './flows.model.js';

@Injectable()
export class FlowsConfig {
  constructor(private readonly config: ConfigService) {}

  get flowsFile(): string {
    return join(this.dataDirectory, FLOWS_FILE);
  }

  get runsFile(): string {
    return join(this.dataDirectory, FLOW_RUNS_FILE);
  }

  get seenReleasesFile(): string {
    return join(this.dataDirectory, SEEN_RELEASES_FILE);
  }

  get githubApiUrl(): string {
    return this.config.get<string>('GITHUB_API_URL') ?? DEFAULT_GITHUB_API_URL;
  }

  private get dataDirectory(): string {
    return resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR);
  }
}
