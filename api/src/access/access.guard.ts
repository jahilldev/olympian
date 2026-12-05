import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AccessConfig } from './access.config.js';
import { TAILSCALE_LOGIN_HEADER } from './access.model.js';

/**
 * Guards the PWA's data API. The server listens on loopback only and is published by
 * `tailscale serve`, so the tailnet is the perimeter; this narrows it to named logins when
 * `ALLOWED_LOGINS` is set.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly config: AccessConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const allowedLogins = this.config.allowedLogins;

    if (allowedLogins.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const login = String(request.headers[TAILSCALE_LOGIN_HEADER] ?? '').toLowerCase();

    return allowedLogins.includes(login);
  }
}
