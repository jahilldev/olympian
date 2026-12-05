import { Injectable } from '@nestjs/common';
import { open, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { HermesConfig } from '../hermes/hermes.config.js';
import { GatewayHealthQuery } from '../hermes/query/gateway-health.hermes.js';
import { ModelService } from '../model/model.service.js';
import {
  ASSISTANT_SERVICE,
  GPU_READING_FILES,
  GRAPHICS_CARD_PATTERN,
  GRAPHICS_CARDS_DIR,
  type Load,
  MEMINFO_FILE,
  MODEL_SERVICE,
  PROBLEM_LOG_PATH,
  PROBLEM_LOG_TAIL_BYTES,
  type System,
} from './health.model.js';
import { gpuFromReadings, logProblems, memoryFromMeminfo } from './health.utility.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly hermesConfig: HermesConfig,
    private readonly gatewayHealth: GatewayHealthQuery,
    private readonly model: ModelService,
  ) {}

  /** How the machine and the services the assistant depends on are doing, and what Hermes last complained of. */
  async system(): Promise<System> {
    const [gatewayReachable, modelOverview, load, logTail] = await Promise.all([
      this.gatewayHealth.isReachable(),
      this.model.overview(),
      this.load(),
      this.problemLogTail(),
    ]);
    const loadedModels = modelOverview.models.filter((model) => model.loaded);

    return {
      ...load,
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

  /** How full the machine's memory is, how hard its graphics card is working and how fast the model is writing, right now. */
  async load(): Promise<Load> {
    const [meminfoText, gpu, speed] = await Promise.all([
      readFile(MEMINFO_FILE, 'utf8').catch(() => ''),
      this.gpuLoad(),
      this.model.speed(),
    ]);

    return { memory: memoryFromMeminfo(meminfoText), gpu, speed };
  }

  /** The first graphics card whose driver reports its load. */
  private async gpuLoad(): Promise<Load['gpu']> {
    const entries = await readdir(GRAPHICS_CARDS_DIR).catch(() => [] as string[]);

    for (const card of entries.filter((entry) => GRAPHICS_CARD_PATTERN.test(entry))) {
      const reading = (file: string) =>
        readFile(join(GRAPHICS_CARDS_DIR, card, 'device', file), 'utf8').catch(() => '');
      const gpu = gpuFromReadings({
        busyPercent: await reading(GPU_READING_FILES.busyPercent),
        memoryUsed: await reading(GPU_READING_FILES.memoryUsed),
        memoryTotal: await reading(GPU_READING_FILES.memoryTotal),
      });

      if (gpu) {
        return gpu;
      }
    }

    return null;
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
