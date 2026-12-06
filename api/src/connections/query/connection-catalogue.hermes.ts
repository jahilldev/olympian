import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { CATALOGUE_NO_SIGN_IN } from '../connections.model.js';
import { hermesCatalogueSchema } from '../connections.schema.js';

@Injectable()
export class ConnectionCatalogueQuery {
  private readonly logger = new Logger(ConnectionCatalogueQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** The services in Hermes' catalogue that connect with an address alone. */
  async withoutSignIn() {
    return this.normaliseResponse(await this.hermes.command(['connectors']));
  }

  private normaliseResponse(body: unknown) {
    const [catalogue, errors] = parseSchema(hermesCatalogueSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected catalogue from Hermes: ${errors.join('; ')}`);
    }

    return (catalogue?.entries ?? [])
      .filter((entry) => entry.auth === CATALOGUE_NO_SIGN_IN)
      .map(({ name, description, url }) => ({ name, description, url, tokenHint: null }));
  }
}
