import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { DEFAULT_DATA_DIR } from '../app.model.js';
import {
  CLOUD_FILE,
  DEFAULT_MODEL_CONTEXT,
  DEFAULT_MODEL_SLOTS,
  DEFAULT_MODEL_URL,
} from './model.model.js';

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

  /**
   * How many conversations the model server answers at once, each keeping its own place. Setup
   * loads the model with as many.
   */
  get slots(): number {
    return Number(this.config.get<string>('MODEL_SLOTS')) || DEFAULT_MODEL_SLOTS;
  }

  /** Where the OpenRouter key and shortlist are kept. */
  get cloudFile(): string {
    return join(resolve(this.config.get<string>('DATA_DIR') ?? DEFAULT_DATA_DIR), CLOUD_FILE);
  }

  get defaultModel(): string {
    return this.config.get<string>('MODEL_NAME') ?? '';
  }
}
