import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { HermesConfig } from './hermes.config.js';

/**
 * Lets in the Olympian plugin, which runs inside Hermes and has no login. It sends the key the
 * server already uses to reach Hermes, the one secret the two share; with no key set, nothing
 * gets in.
 */
@Injectable()
export class HermesPluginGuard implements CanActivate {
  constructor(private readonly config: HermesConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const sentKey = Buffer.from(
      String(request.headers.authorization ?? '').replace(/^Bearer /, ''),
    );
    const apiKey = Buffer.from(this.config.apiKey);

    return (
      apiKey.length > 0 && sentKey.length === apiKey.length && timingSafeEqual(sentKey, apiKey)
    );
  }
}
