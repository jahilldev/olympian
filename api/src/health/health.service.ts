import { Injectable } from '@nestjs/common';
import { open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HermesConfig } from '../hermes/hermes.config.js';
import { GatewayHealthQuery } from '../hermes/query/gateway-health.hermes.js';
import { ModelService } from '../model/model.service.js';
import {
  ASSISTANT_SERVICE,
  MEMINFO_FILE,
  MODEL_SERVICE,
  PROBLEM_LOG_PATH,
  PROBLEM_LOG_TAIL_BYTES,
  type System,
} from './health.model.js';
import { logProblems, memoryFromMeminfo } from './health.utility.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly hermesConfig: HermesConfig,
    private readonly gatewayHealth: GatewayHealthQuery,
    private readonly model: ModelService,
  ) {}

  /** How the machine and the services the assistant depends on are doing, and what Hermes last complained of. */
  async system(): Promise<System> {
    const [gatewayReachable, modelOverview, meminfoText, logTail] = await Promise.all([
      this.gatewayHealth.isReachable(),
      this.model.overview(),
      readFile(MEMINFO_FILE, 'utf8').catch(() => ''),
      this.problemLogTail(),
    ]);
    const loadedModels = modelOverview.models.filter((model) => model.loaded);

    return {
      memory: memoryFromMeminfo(meminfoText),
      services: [
        { name: ASSISTANT_SERVICE, running: gatewayReachable, detail: null },
        {
          name: MODEL_SERVICE,
          running: modelOverview.reachable,
          detail: loadedModels.map((model) => model.id).join(', ') || null,
        },
      ],
      problems: logProblems(logTail),
    };
  }

  private async problemLogTail(): Promise<string> {
    const log = await open(join(this.hermesConfig.home, ...PROBLEM_LOG_PATH), 'r').catch(
      () => null,
    );

    if (!log) {
      return '';
    }

    try {
      const { size } = await log.stat();
      const start = Math.max(0, size - PROBLEM_LOG_TAIL_BYTES);
      const { buffer, bytesRead } = await log.read(
        Buffer.alloc(size - start),
        0,
        size - start,
        start,
      );

      return buffer.toString('utf8', 0, bytesRead);
    } finally {
      await log.close();
    }
  }
}
