import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_MODEL_URL } from './model.model.js';

@Injectable()
export class ModelConfig {
  constructor(private readonly config: ConfigService) {}

  get url(): string {
    return (this.config.get<string>('MODEL_URL') ?? DEFAULT_MODEL_URL).replace(/\/$/, '');
  }

  get key(): string {
    return this.config.get<string>('MODEL_KEY') ?? '';
  }

  get defaultModel(): string {
    return this.config.get<string>('MODEL_NAME') ?? '';
  }
}
