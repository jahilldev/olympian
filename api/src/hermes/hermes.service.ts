import {
  BadGatewayException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { promisify } from 'node:util';
import { HermesConfig } from './hermes.config.js';
import {
  HERMES_COMMAND_TIMEOUT_MS,
  HERMES_PROFILE,
  HERMES_REQUEST_TIMEOUT_MS,
  PLUGIN_COMMAND,
  type HermesRequest,
} from './hermes.model.js';
import { hermesErrorMessage, hermesUrl } from './hermes.utility.js';

/** The one door to Hermes: its gateway's API server, and the Olympian plugin's commands for what that API lacks. */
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

  /**
   * Starts one of the plugin's commands that goes on for a while and is spoken to as it runs: it
   * prints a line of JSON for each thing it has to say, and reads lines typed to it. A secret
   * goes in `environment`, never in the arguments, which any process on the machine can list.
   */
  spawnCommand(
    commandArguments: string[],
    environment: Record<string, string> = {},
  ): ChildProcessWithoutNullStreams {
    return spawn(this.config.command, ['-p', HERMES_PROFILE, PLUGIN_COMMAND, ...commandArguments], {
      env: { ...process.env, ...environment },
    });
  }

  /**
   * Runs one of the Olympian plugin's commands (`hermes -p olympian olympian …`) and returns the
   * JSON it prints. The plugin prints its JSON whether or not it succeeded, so a refusal comes
   * back as `{ error }` for the caller to read.
   *
   * @throws BadGatewayException when the command cannot run or prints no JSON.
   */
  async command(
    commandArguments: string[],
    timeoutMs = HERMES_COMMAND_TIMEOUT_MS,
  ): Promise<unknown> {
    const { stdout } = await promisify(execFile)(
      this.config.command,
      ['-p', HERMES_PROFILE, PLUGIN_COMMAND, ...commandArguments],
      { timeout: timeoutMs },
    ).catch((error: { stdout?: string }) => ({ stdout: error.stdout ?? '' }));

    try {
      return JSON.parse(stdout.trim().split('\n').at(-1) ?? '') as unknown;
    } catch {
      throw new BadGatewayException('Hermes did not answer the command');
    }
  }
}
