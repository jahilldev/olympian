import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseSchema } from '../common/schema.utility.js';
import { HermesConfig } from '../hermes/hermes.config.js';
import { ModelConfig } from './model.config.js';
import {
  CLOUD_PROVIDER,
  LOCAL_PROVIDER,
  PROFILE_ENV_FILE,
  type CloudModel,
  type ModelOverview,
  type StoredCloud,
} from './model.model.js';
import { storedCloudSchema } from './model.schema.js';
import { matchingCloudModels, replyCost, withOpenRouterKey } from './model.utility.js';
import { CloudCatalogueQuery } from './query/cloud-catalogue.openrouter.js';
import { CloudCreditQuery } from './query/cloud-credit.openrouter.js';
import { CloudKeyQuery } from './query/cloud-key.openrouter.js';
import { ModelListQuery } from './query/model-list.server.js';
import { ModelSpeedQuery, type ModelSpeed } from './query/model-speed.server.js';
import { ModelStatusQuery } from './query/model-status.server.js';

/**
 * The models the assistant can answer with: the ones the local model server offers, and a
 * shortlist picked from OpenRouter's catalogue, which run in the cloud and are paid for by the
 * token. A cloud model can be used only once it is on the shortlist and a key is saved.
 */
@Injectable()
export class ModelService {
  private cloud: Promise<StoredCloud> | null = null;

  constructor(
    private readonly config: ModelConfig,
    private readonly hermesConfig: HermesConfig,
    private readonly modelList: ModelListQuery,
    private readonly modelStatus: ModelStatusQuery,
    private readonly modelSpeed: ModelSpeedQuery,
    private readonly cloudCatalogue: CloudCatalogueQuery,
    private readonly cloudKey: CloudKeyQuery,
    private readonly cloudCredit: CloudCreditQuery,
  ) {}

  /** How fast the model is writing now and wrote its last reply; null when the server does not say. */
  speed(): Promise<ModelSpeed> {
    return this.modelSpeed.getCurrent();
  }

  /** How many tokens of conversation the local model holds. */
  contextTokens(): number {
    return this.config.contextTokens;
  }

  /** How many conversations the local model answers at once. */
  slots(): number {
    return this.config.slots;
  }

  /** The models the assistant can answer with, and which local ones are in memory or busy now. */
  async overview(): Promise<ModelOverview> {
    const [offeredIds, loadedModels, storedCloud] = await Promise.all([
      this.modelList.getOffered(),
      this.modelStatus.getLoaded(),
      this.readCloud(),
    ]);

    return {
      reachable: offeredIds !== null,
      default: this.config.defaultModel,
      contextTokens: this.config.contextTokens,
      models: (offeredIds ?? []).map((id) => {
        const loadedModel = loadedModels.find((loaded) => loaded.id === id);

        return { id, loaded: loadedModel !== undefined, busy: loadedModel?.busy ?? false };
      }),
      cloud: { connected: storedCloud.key !== null, models: storedCloud.shortlist },
    };
  }

  /** Whether a model is one of the shortlisted cloud models, and a key is saved to reach it. */
  async isCloudModel(modelId: string): Promise<boolean> {
    const storedCloud = await this.readCloud();

    return storedCloud.key !== null && storedCloud.shortlist.some((model) => model.id === modelId);
  }

  /**
   * About what a reply cost in US dollars, from the model's list prices; null for a local model,
   * which costs nothing by the token.
   */
  async costOfReply(
    modelId: string | undefined,
    usage: { inputTokens: number; outputTokens: number },
  ): Promise<number | null> {
    const storedCloud = await this.readCloud();
    const cloudModel = storedCloud.shortlist.find((model) => model.id === modelId);

    return cloudModel && storedCloud.key !== null ? replyCost(cloudModel, usage) : null;
  }

  /** What Hermes calls the provider a model is reached through: OpenRouter's, or the local server's. */
  async providerFor(modelId: string): Promise<string> {
    return (await this.isCloudModel(modelId)) ? CLOUD_PROVIDER : LOCAL_PROVIDER;
  }

  /**
   * Cloud models that can call tools and whose name or id has every word asked for.
   *
   * @throws BadGatewayException when OpenRouter does not answer.
   */
  async searchCloud(query: string): Promise<CloudModel[]> {
    return matchingCloudModels(await this.catalogue(), query);
  }

  /** The credit left at OpenRouter in US dollars; null without a key, or when it does not say. */
  async cloudCreditRemaining(): Promise<number | null> {
    const { key } = await this.readCloud();

    return key === null ? null : this.cloudCredit.getRemaining(key);
  }

  /**
   * Saves the OpenRouter key, here and where Hermes reads it, once OpenRouter has accepted it.
   *
   * @throws BadRequestException when OpenRouter refuses the key.
   * @throws BadGatewayException when OpenRouter does not answer.
   */
  async saveCloudKey(key: string): Promise<ModelOverview> {
    const accepted = await this.cloudKey.isAccepted(key).catch(() => {
      throw new BadGatewayException('OpenRouter is not answering, so the key could not be checked');
    });

    if (!accepted) {
      throw new BadRequestException('OpenRouter does not accept that key');
    }

    await this.writeCloud({ ...(await this.readCloud()), key });

    return this.overview();
  }

  /** Forgets the OpenRouter key. The shortlist stays, and is offered again once a key is saved. */
  async removeCloudKey(): Promise<ModelOverview> {
    await this.writeCloud({ ...(await this.readCloud()), key: null });

    return this.overview();
  }

  /**
   * Puts a model from the catalogue on the shortlist.
   *
   * @throws NotFoundException when the catalogue has no such model that can call tools.
   * @throws BadGatewayException when OpenRouter does not answer.
   */
  async shortlistCloudModel(modelId: string): Promise<ModelOverview> {
    const catalogueModel = (await this.catalogue()).find((model) => model.id === modelId);

    if (!catalogueModel) {
      throw new NotFoundException('OpenRouter has no such model that can use tools');
    }

    const storedCloud = await this.readCloud();

    await this.writeCloud({
      ...storedCloud,
      shortlist: [...storedCloud.shortlist.filter((model) => model.id !== modelId), catalogueModel],
    });

    return this.overview();
  }

  async unlistCloudModel(modelId: string): Promise<ModelOverview> {
    const storedCloud = await this.readCloud();

    await this.writeCloud({
      ...storedCloud,
      shortlist: storedCloud.shortlist.filter((model) => model.id !== modelId),
    });

    return this.overview();
  }

  private catalogue(): Promise<CloudModel[]> {
    return this.cloudCatalogue.getToolCapable().catch(() => {
      throw new BadGatewayException('OpenRouter is not answering');
    });
  }

  /** Read from the file once, then held: this server is the only writer. */
  private readCloud(): Promise<StoredCloud> {
    this.cloud ??= readFile(this.config.cloudFile, 'utf8')
      .then((fileText) => parseSchema(storedCloudSchema, JSON.parse(fileText))[0])
      .catch(() => null)
      .then((storedCloud) => storedCloud ?? { key: null, shortlist: [] });

    return this.cloud;
  }

  /**
   * Keeps the key and shortlist, and hands the key to Hermes, which reads its own .env at each
   * call: a key saved or removed is in force from the next message, with nothing to restart.
   */
  private async writeCloud(storedCloud: StoredCloud): Promise<void> {
    const profileEnvFile = join(this.hermesConfig.home, PROFILE_ENV_FILE);
    const profileEnvText = await readFile(profileEnvFile, 'utf8').catch(() => '');

    this.cloud = Promise.resolve(storedCloud);
    await mkdir(dirname(this.config.cloudFile), { recursive: true });
    await writeFile(this.config.cloudFile, JSON.stringify(storedCloud, null, 2), { mode: 0o600 });
    await writeFile(profileEnvFile, withOpenRouterKey(profileEnvText, storedCloud.key), {
      mode: 0o600,
    });
  }
}
