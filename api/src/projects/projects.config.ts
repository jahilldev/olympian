import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import { PROJECTS_FILE } from './projects.model.js';

@Injectable()
export class ProjectsConfig {
  constructor(private readonly config: ConfigService) {}

  get projectsFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), PROJECTS_FILE);
  }
}
