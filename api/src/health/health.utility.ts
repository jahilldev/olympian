import {
  type GpuReadings,
  type Load,
  PROBLEM_LIMIT,
  PROBLEM_LINE_PATTERN,
  PROBLEM_MESSAGE_LENGTH,
  type Problem,
  type System,
} from './health.model.js';

/** The machine's memory from Linux's `/proc/meminfo`, whose figures are in kibibytes; null when it does not say. */
export function memoryFromMeminfo(meminfoText: string): System['memory'] {
  const kibibytes = (field: string): number | null => {
    const match = new RegExp(`^${field}:\\s+(\\d+) kB$`, 'm').exec(meminfoText);

    return match ? Number(match[1]) : null;
  };
  const total = kibibytes('MemTotal');
  const available = kibibytes('MemAvailable');

  return total === null || available === null
    ? null
    : { totalBytes: total * 1024, availableBytes: available * 1024 };
}

/** A graphics card's load from its driver's figures: a percentage and two counts of bytes. Null when any is not a number. */
export function gpuFromReadings(readings: GpuReadings): Load['gpu'] {
  const busyPercent = Number(readings.busyPercent.trim() || NaN);
  const memoryUsedBytes = Number(readings.memoryUsed.trim() || NaN);
  const memoryTotalBytes = Number(readings.memoryTotal.trim() || NaN);

  return [busyPercent, memoryUsedBytes, memoryTotalBytes].some(Number.isNaN)
    ? null
    : { busyShare: Math.min(1, Math.max(0, busyPercent / 100)), memoryUsedBytes, memoryTotalBytes };
}

/**
 * The newest warnings and errors in Hermes' log, newest first. A problem logged again and again
 * (a retry, a poll) is one entry with a count, so one noisy fault does not hide the others.
 * Lines that continue an entry, such as a traceback, are passed over.
 */
export function logProblems(logText: string): Problem[] {
  const problems: Problem[] = [];

  for (const line of logText.split('\n')) {
    const match = PROBLEM_LINE_PATTERN.exec(line);

    if (!match) {
      continue;
    }

    const [, day, time, level, source, loggedMessage] = match;
    const message =
      loggedMessage.length > PROBLEM_MESSAGE_LENGTH
        ? `${loggedMessage.slice(0, PROBLEM_MESSAGE_LENGTH - 1)}…`
        : loggedMessage;
    const previous = problems.at(-1);

    if (previous && previous.source === source && previous.message === message) {
      previous.at = localIsoTime(day, time);
      previous.count += 1;
    } else {
      problems.push({
        at: localIsoTime(day, time),
        level: level === 'ERROR' ? 'error' : 'warning',
        source,
        message,
        count: 1,
      });
    }
  }

  return problems.reverse().slice(0, PROBLEM_LIMIT);
}

/** Hermes logs in the machine's own time zone, which is this server's too. */
function localIsoTime(day: string, time: string): string | null {
  const logged = new Date(`${day}T${time}`);

  return Number.isNaN(logged.getTime()) ? null : logged.toISOString();
}
