import { BadGatewayException, HttpException, Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';
import { hermesErrorMessage } from '../../hermes/hermes.utility.js';
import { MODEL_PROVIDER, type ChatTurn } from '../chat.model.js';
import { runEvent, serverSentEvents } from '../chat.utility.js';

@Injectable()
export class SessionChatMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Sends a message (text, or content parts with images) and returns the reply as it is written. Hermes interrupts the run when this
   * connection closes, so the caller holds it open for the whole run and aborts `signal` to stop.
   *
   * @throws HttpException with Hermes' status when it refuses the turn (404 unknown session,
   *   429 too many runs).
   */
  async stream(sessionId: string, turn: ChatTurn, signal: AbortSignal) {
    const response = await this.hermes.request(
      `/api/sessions/${encodeURIComponent(sessionId)}/chat/stream`,
      {
        method: 'POST',
        body: {
          message: turn.content,
          // Hermes pins a session to the model of its first turn and ignores a later request's
          // model unless the request locks it, so every named model is sent as a lock.
          ...(turn.model
            ? { model: turn.model, provider: MODEL_PROVIDER, require_model_lock: true }
            : {}),
          ...(turn.instructions ? { instructions: turn.instructions } : {}),
          ...(turn.reasoning ? { model_options: { reasoning: turn.reasoning } } : {}),
        },
        signal,
      },
    );

    if (!response.ok || !response.body) {
      const body: unknown = await response.json().catch(() => null);
      const errorMessage = hermesErrorMessage(body, response.status);

      throw response.status >= 400 && response.status < 500
        ? new HttpException(errorMessage, response.status)
        : new BadGatewayException(errorMessage);
    }

    return this.normaliseResponse(response.body);
  }

  private async *normaliseResponse(body: ReadableStream<Uint8Array>) {
    for await (const serverSentEvent of serverSentEvents(body)) {
      const event = runEvent(serverSentEvent);

      if (event) {
        yield event;
      }
    }
  }
}
