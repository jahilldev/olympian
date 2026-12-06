import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { FlowsConfig } from '../flows.config.js';
import { GITHUB_API_VERSION, GITHUB_REQUEST_TIMEOUT_MS } from '../flows.model.js';
import { githubReleaseSchema } from '../flows.schema.js';

export type LatestRelease = NonNullable<ReturnType<LatestReleaseQuery['normaliseResponse']>>;

@Injectable()
export class LatestReleaseQuery {
  private readonly logger = new Logger(LatestReleaseQuery.name);

  constructor(private readonly config: FlowsConfig) {}

  /**
   * The newest published release of a public repository, asked without a token. Null when it
   * has none, the repository is private or gone, or GitHub cannot be reached.
   */
  async forRepository(repository: string) {
    const response = await globalThis
      .fetch(`${this.config.githubApiUrl}/repos/${repository}/releases/latest`, {
        headers: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': GITHUB_API_VERSION,
          'User-Agent': 'achilles',
        },
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      })
      .catch(() => null);

    if (!response?.ok) {
      return null;
    }

    return this.normaliseResponse(await response.json().catch(() => null));
  }

  private normaliseResponse(body: unknown) {
    const [release, errors] = parseSchema(githubReleaseSchema, body);

    if (!release) {
      this.logger.warn(`Unexpected release from GitHub: ${errors?.join('; ')}`);

      return null;
    }

    return {
      tag: release.tag_name,
      name: release.name || release.tag_name,
      url: release.html_url,
      notes: release.body ?? '',
    };
  }
}
