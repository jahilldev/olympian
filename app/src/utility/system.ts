import { MEMORY_TIGHT_SHARE, type Load, type System } from '../model';

/** The share of the machine's memory in use, from 0 to 1. */
export function memoryShare(memory: NonNullable<Load['memory']>): number {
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

/** The share of the graphics card's memory in use, from 0 to 1. */
export function gpuMemoryShare(gpu: NonNullable<Load['gpu']>): number {
  return gpu.memoryTotalBytes > 0 ? gpu.memoryUsedBytes / gpu.memoryTotalBytes : 0;
}

/** 0.4239 → "42%". */
export function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/**
 * Where each sample of a live plot sits, in the plot's own units. The newest is at the right
 * edge and each older one a fixed step to its left, so a plot with little history starts part
 * way across and fills leftwards instead of stretching what it has.
 */
export function plotPoints(
  shares: number[],
  plot: { width: number; height: number; capacity: number },
): { x: number; y: number }[] {
  const step = plot.width / Math.max(1, plot.capacity - 1);

  return shares.map((share, index) => ({
    x: plot.width - (shares.length - 1 - index) * step,
    y: plot.height - Math.min(1, Math.max(0, share)) * plot.height,
  }));
}

/** The SVG path through a plot's points, and the same path closed down to the baseline for its fill. */
export function plotPaths(
  points: { x: number; y: number }[],
  height: number,
): { line: string; area: string } {
  if (points.length === 0) {
    return { line: '', area: '' };
  }

  const line = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');

  return {
    line,
    area: `${line} L${points.at(-1)!.x.toFixed(1)} ${height} L${points[0].x.toFixed(1)} ${height} Z`,
  };
}
