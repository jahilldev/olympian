import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_MODEL_CONTEXT, DEFAULT_MODEL_URL } from './model.model.js';

@Injectable()
export class ModelConfig {
  constructor(private readonly config: ConfigService) {}

  get url(): string {
    return (this.config.get<string>('MODEL_URL') ?? DEFAULT_MODEL_URL).replace(/\/$/, '');
  }

  get key(): string {
    return this.config.get<string>('MODEL_KEY') ?? '';
  }

  /** The context window the model is loaded with, which Hermes is told too. */
  get contextTokens(): number {
    return Number(this.config.get<string>('MODEL_CONTEXT')) || DEFAULT_MODEL_CONTEXT;
  }

  get defaultModel(): string {
    return this.config.get<string>('MODEL_NAME') ?? '';
  }
}
