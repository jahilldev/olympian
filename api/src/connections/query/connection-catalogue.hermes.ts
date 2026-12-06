import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { CATALOGUE_NO_SIGN_IN, CATALOGUE_SIGN_IN } from '../connections.model.js';
import { hermesCatalogueSchema } from '../connections.schema.js';

@Injectable()
export class ConnectionCatalogueQuery {
  private readonly logger = new Logger(ConnectionCatalogueQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** The services in Hermes' catalogue that connect with an address alone or a browser sign-in. */
  async connectable() {
    return this.normaliseResponse(await this.hermes.command(['connectors']));
  }

  private normaliseResponse(body: unknown) {
    const [catalogue, errors] = parseSchema(hermesCatalogueSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected catalogue from Hermes: ${errors.join('; ')}`);
    }

    return (catalogue?.entries ?? [])
      .filter((entry) => [CATALOGUE_NO_SIGN_IN, CATALOGUE_SIGN_IN].includes(entry.auth))
      .map(({ name, description, url, auth }) => ({
        name,
        description,
        url,
        tokenHint: null,
        signIn: auth === CATALOGUE_SIGN_IN,
        client: null,
      }));
  }
}
