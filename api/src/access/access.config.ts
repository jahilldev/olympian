import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AccessConfig {
  constructor(private readonly config: ConfigService) {}

  /** Tailscale logins allowed in; empty means anyone who can reach the server. */
  get allowedLogins(): string[] {
    return (this.config.get<string>('ALLOWED_LOGINS') ?? '')
      .split(',')
      .map((login) => login.trim().toLowerCase())
      .filter(Boolean);
  }
}
