import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { MESSAGE_LIST_LIMIT } from '../chat.model.js';
import { hermesMessageListSchema } from '../chat.schema.js';
import { messageImages } from '../chat.utility.js';

@Injectable()
export class MessageImagesQuery {
  constructor(private readonly hermes: HermesService) {}

  /** The images one stored message carries, in order; none when the message is not found. */
  async getForMessage(sessionId: string, messageId: string) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}/messages`, {
      query: { limit: MESSAGE_LIST_LIMIT, order: 'latest' },
    });

    return this.normaliseResponse(body, messageId);
  }

  private normaliseResponse(body: unknown, messageId: string) {
    const [list] = parseSchema(hermesMessageListSchema, body);
    const message = list?.data.find((row) => String(row.id) === messageId);

    return message ? messageImages(message) : [];
  }
}
