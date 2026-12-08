import {
  FAILED_STATUS,
  HERMES_SILENT_MARK,
  PAUSED_STATE,
  RUN_RESPONSE_HEADING,
  RUNNING_EXECUTION_STATUS,
  WATCH_CHANGED_MARK,
  WATCH_NAME_LENGTH,
  WATCH_PROMPT_MARK,
  WATCH_UNCHANGED_LINE,
  type HermesJob,
  type Job,
  type WatchOutcome,
} from './schedule.model.js';

/**
 * A job as Hermes holds it. Hermes knows nothing of projects, nor which session a job's run is
 * written in, so the service says both.
 */
export function toJob(hermesJob: HermesJob): Job {
  return {
    id: hermesJob.id,
    name: hermesJob.name ?? '',
    prompt: hermesJob.prompt ?? '',
    schedule: hermesJob.schedule_display ?? '',
    paused: hermesJob.state === PAUSED_STATE || hermesJob.enabled === false,
    nextRunAt: hermesJob.next_run_at ?? null,
    lastRunAt: hermesJob.last_run_at ?? null,
    lastStatus: hermesJob.last_status ?? null,
    lastError: hermesJob.last_error ?? null,
    repeat: hermesJob.repeat?.times ?? null,
    runsCompleted: hermesJob.repeat?.completed ?? 0,
    skills: hermesJob.skills ?? [],
    model: hermesJob.model || null,
    running: hermesJob.live_execution?.status === RUNNING_EXECUTION_STATUS,
    // Hermes keeps the run-now mark until the run ends; it is still waiting only while the next
    // run is the one the mark asked for, since beginning the run puts the schedule back.
    starting: hermesJob.manual_run_at != null && hermesJob.manual_run_at === hermesJob.next_run_at,
    watch: watchSubject(hermesJob.prompt ?? ''),
    projectId: null,
    runSessionId: null,
  };
}

/**
 * The jobs that have run since they were last seen. A job seen for the first time is not counted:
 * its last run happened before anyone was watching, and announcing it would repeat old news after
 * every restart.
 */
export function jobsRunSince(lastRunByJob: ReadonlyMap<string, string | null>, jobs: Job[]): Job[] {
  return jobs.filter((job) => {
    if (!lastRunByJob.has(job.id)) {
      return false;
    }

    return job.lastRunAt !== null && job.lastRunAt !== lastRunByJob.get(job.id);
  });
}

export function jobFailed(job: Job): boolean {
  return job.lastStatus === FAILED_STATUS;
}

/** `2026-12-05_09-00-03.md` → `2026-12-05T09:00:03`, a local time as Hermes wrote it. */
export function runTimeFromFileName(fileName: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.md$/.exec(fileName);

  return match ? `${match[1]}T${match[2]}:${match[3]}:${match[4]}` : null;
}

/** `2026-12-05T09:00:03` → `2026-12-05_09-00-03.md`, the file Hermes wrote that run to; null for anything else. */
export function runFileName(ranAt: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(ranAt);

  return match ? `${match[1]}_${match[2]}-${match[3]}-${match[4]}.md` : null;
}

/**
 * What a run replied. Hermes writes each run's file with a header and the whole prompt before the
 * reply; a file without that layout is shown as it is.
 */
export function runResponse(outputFileText: string): string {
  const headingIndex = outputFileText.lastIndexOf(RUN_RESPONSE_HEADING);

  return headingIndex === -1
    ? outputFileText.trim()
    : outputFileText.slice(headingIndex + RUN_RESPONSE_HEADING.length).trim();
}

/**
 * What a watch is told on every run. The job itself is the record that it is a watch: the first
 * line carries the mark and the subject, so nothing beside Hermes' own job list has to agree
 * with it.
 */
export function watchPrompt(subject: string, stateFile: string): string {
  return [
    `${WATCH_PROMPT_MARK}${singleLine(subject)}`,
    '',
    'You are checking the subject above for changes, on a schedule. Nobody reads along as you work, and your reply is only passed on when something changed.',
    '',
    '1. Find how the subject stands now, with a web search, by reading the page, or with whatever other tool fits.',
    `2. Read ${stateFile}, which holds what you found last time. On the first check it does not exist.`,
    '3. Compare the two. Only a real change in the subject counts: not different wording, a page laid out differently, or the time of the check.',
    `4. Write how the subject stands now to ${stateFile}, replacing what was there: short, factual, with the date of this check.`,
    '5. Begin your reply with exactly one of these two lines:',
    `   ${WATCH_UNCHANGED_LINE}`,
    `   ${WATCH_CHANGED_MARK} one sentence saying what changed`,
    '',
    `After a ${WATCH_CHANGED_MARK} line, give the details and where you found them. On the first check, begin with "${WATCH_CHANGED_MARK} Now watching." and say how the subject stands. If you could not find out how it stands, begin with ${WATCH_UNCHANGED_LINE}, say what went wrong, and leave the file as it was.`,
  ].join('\n');
}

/** What a job watches, read from its prompt; null when the job is an ordinary task. */
export function watchSubject(prompt: string): string | null {
  const [firstLine = ''] = prompt.split('\n');

  return firstLine.startsWith(WATCH_PROMPT_MARK)
    ? firstLine.slice(WATCH_PROMPT_MARK.length).trim() || null
    : null;
}

/**
 * What a watch's run found, from the line its reply begins with. A reply that follows neither
 * form counts as a change, so that a run gone wrong is seen and not silently dropped.
 */
export function watchOutcome(output: string): WatchOutcome {
  const firstLine = output.trim().split('\n')[0]?.replace(/[*_`]/g, '').trim() ?? '';

  const unchanged = [WATCH_UNCHANGED_LINE, HERMES_SILENT_MARK].some((mark) =>
    firstLine.toUpperCase().startsWith(mark),
  );

  if (unchanged) {
    return { changed: false };
  }

  const summary = firstLine.toUpperCase().startsWith(WATCH_CHANGED_MARK)
    ? firstLine.slice(WATCH_CHANGED_MARK.length).trim()
    : firstLine;

  return { changed: true, summary };
}

/** A watch's name in the list: its subject on one line, cut at a word where it runs long. */
export function watchName(subject: string): string {
  const line = singleLine(subject);

  if (line.length <= WATCH_NAME_LENGTH) {
    return line;
  }

  const cut = line.slice(0, WATCH_NAME_LENGTH);

  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), WATCH_NAME_LENGTH / 2)).trimEnd()}…`;
}

/** `Price of the Fuji X100VI` at a given time → `price-of-the-fuji-x100vi-lq3k2a.md`: a file no other watch has. */
export function watchStateFileName(subject: string, createdAt: Date): string {
  const slug = singleLine(subject)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  return `${slug || 'watch'}-${createdAt.getTime().toString(36)}.md`;
}

function singleLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
