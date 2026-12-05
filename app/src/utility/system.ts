import { MEMORY_TIGHT_SHARE, type System } from '../model';

/** The share of the machine's memory in use, from 0 to 1. */
export function memoryShare(memory: NonNullable<System['memory']>): number {
  return memory.totalBytes > 0 ? 1 - memory.availableBytes / memory.totalBytes : 0;
}

/** 25769803776 → "24 GB": memory in the unit people buy it in. */
export function gigabytes(bytes: number): string {
  const amount = bytes / 1024 ** 3;

  return `${amount >= 10 ? Math.round(amount) : amount.toFixed(1)} GB`;
}

/**
 * One line for the settings page: the first thing wrong, a service that is down before memory
 * that is nearly full, or that all is well.
 */
export function systemSummary(system: System | null): string {
  if (!system) {
    return 'Checking';
  }

  const stopped = system.services.find((service) => !service.running);

  if (stopped) {
    return `${stopped.name} is not answering`;
  }

  if (system.memory && memoryShare(system.memory) >= MEMORY_TIGHT_SHARE) {
    return 'Memory is nearly full';
  }

  return 'Everything is running';
}
