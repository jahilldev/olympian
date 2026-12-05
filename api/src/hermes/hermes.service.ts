import {
  BadGatewayException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { HermesConfig } from './hermes.config.js';
import { HERMES_REQUEST_TIMEOUT_MS, type HermesRequest } from './hermes.model.js';
import { hermesErrorMessage, hermesUrl } from './hermes.utility.js';

/** The one door to the Hermes gateway's API server: every query class calls through it. */
@Injectable()
export class HermesService {
  constructor(private readonly config: HermesConfig) {}

  /**
   * Sends a request and returns the raw response, for callers that read a stream.
   *
   * @throws ServiceUnavailableException when the gateway cannot be reached.
   */
  async request(path: string, request: HermesRequest = {}): Promise<Response> {
    try {
      return await globalThis.fetch(hermesUrl(this.config.apiUrl, path, request.query), {
        method: request.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          ...(request.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
        signal: request.signal,
      });
    } catch (error) {
      if (request.signal?.aborted) {
        throw error;
      }

      throw new ServiceUnavailableException('The Hermes gateway is not reachable');
    }
  }

  /**
   * Sends a request and returns its JSON body.
   *
   * @throws HttpException carrying Hermes' own status for a 4xx, so a missing session stays a 404.
   * @throws BadGatewayException for any other failure.
   */
  async json(path: string, request: HermesRequest = {}): Promise<unknown> {
    const response = await this.request(path, {
      ...request,
      signal: request.signal ?? AbortSignal.timeout(HERMES_REQUEST_TIMEOUT_MS),
    });
    const body: unknown = await response.json().catch(() => null);

    if (response.ok) {
      return body;
    }

    const message = hermesErrorMessage(body, response.status);

    if (response.status >= 400 && response.status < 500 && response.status !== 401) {
      throw new HttpException(message, response.status);
    }

    throw new BadGatewayException(message);
  }
}
