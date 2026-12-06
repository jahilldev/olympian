import { Injectable } from '@nestjs/common';
import { createInterface } from 'node:readline';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import {
  CLIENT_SECRET_VARIABLE,
  SIGN_IN_FAILED,
  type SignInClient,
  type SignInOutcome,
} from '../connections.model.js';
import { hermesSignInLineSchema } from '../connections.schema.js';

/** A sign-in under way: the page to open, how it ends, and the two things it can be told. */
export interface SignInAttempt {
  /** Null when Hermes still held a grant that works, so there is nothing to open. */
  authUrl: string | null;
  outcome: Promise<SignInOutcome>;
  /** Passes on the address a browser on another device was sent back to. */
  sendRedirect: (url: string) => void;
  cancel: () => void;
}

@Injectable()
export class ConnectionSignInMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Starts signing in to a service through Hermes, which keeps the grant in its profile. Resolves
   * once Hermes names the page to open, or has ended without needing one. A service that
   * registers no client by itself is signed in to with the one the person registered.
   */
  begin(name: string, url: string, client: SignInClient | null = null): Promise<SignInAttempt> {
    const command = client
      ? this.hermes.spawnCommand(
          [
            'sign-in',
            name,
            url,
            '--client-id',
            client.id,
            '--redirect-port',
            String(client.redirectPort),
          ],
          { [CLIENT_SECRET_VARIABLE]: client.secret },
        )
      : this.hermes.spawnCommand(['sign-in', name, url]);
    const lines = createInterface({ input: command.stdout });

    return new Promise((resolveAttempt) => {
      let settleOutcome: (outcome: SignInOutcome) => void = () => undefined;
      const outcome = new Promise<SignInOutcome>((resolve) => (settleOutcome = resolve));
      const attempt = (authUrl: string | null): SignInAttempt => ({
        authUrl,
        outcome,
        sendRedirect: (redirectUrl) => command.stdin.write(`${redirectUrl.replace(/\s/g, '')}\n`),
        cancel: () => command.kill(),
      });

      lines.on('line', (line) => {
        const message = this.normaliseResponse(line);

        if (message?.authUrl) {
          resolveAttempt(attempt(message.authUrl));
        }

        if (message?.outcome) {
          settleOutcome(message.outcome);
          resolveAttempt(attempt(null));
        }
      });
      command.on('error', () => undefined);
      command.on('close', () => {
        settleOutcome({ approved: false, error: SIGN_IN_FAILED });
        resolveAttempt(attempt(null));
      });
    });
  }

  private normaliseResponse(line: string) {
    if (!line.trim().startsWith('{')) {
      return null;
    }

    let body: unknown;

    try {
      body = JSON.parse(line);
    } catch {
      return null;
    }

    const [message] = parseSchema(hermesSignInLineSchema, body);

    if (message?.auth_url) {
      return { authUrl: message.auth_url, outcome: null };
    }

    if (message?.status === 'approved') {
      return { authUrl: null, outcome: { approved: true } as SignInOutcome };
    }

    if (message?.error) {
      return { authUrl: null, outcome: { approved: false, error: message.error } as SignInOutcome };
    }

    return null;
  }
}
