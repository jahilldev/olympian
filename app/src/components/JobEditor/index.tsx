import { useState } from 'preact/hooks';
import { useJobRuns } from '../../hooks/use-job-runs';
import { useSkills } from '../../hooks/use-skills';
import {
  SCHEDULE_EXAMPLES,
  TASK_EXAMPLES,
  type Job,
  type JobInput,
  type JobRun,
  type ModelOverview,
  type Project,
} from '../../model';
import { Icon } from '../Icon';
import { JobRuns } from '../JobRuns';
import { ModelSelect } from '../ModelSelect';
import { ProjectSelect } from '../ProjectSelect';
import { JobOptions } from './JobOptions';
import { RunSessionLink } from './RunSessionLink';

interface JobEditorProps {
  /** The job being edited, or null for a new one. */
  job: Job | null;
  /** The models there are to run it; null while the model server is being asked. */
  overview: ModelOverview | null;
  projects: Project[];
  /** The project a new task starts in; null for none. */
  projectId: string | null;
  error: string | null;
  onSave: (job: JobInput) => void;
  onDelete: () => void;
  onAskRun: (run: JobRun) => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted';

export function JobEditor(props: JobEditorProps) {
  const { job, error, onSave, onDelete, onAskRun } = props;
  const [name, setName] = useState(job?.name ?? '');
  const [schedule, setSchedule] = useState(job?.schedule ?? '');
  const [prompt, setPrompt] = useState(job?.prompt ?? '');
  const [repeat, setRepeat] = useState(job?.repeat ? String(job.repeat) : '');
  const [skills, setSkills] = useState(job?.skills ?? []);
  const [modelId, setModelId] = useState(job?.model ?? null);
  const [projectId, setProjectId] = useState(job ? job.projectId : props.projectId);
  const installedSkills = useSkills();
  const runs = useJobRuns(job?.id ?? null, job?.lastRunAt ?? null);
  const watchedSubject = job?.watch ?? null;
  const complete = name.trim() && schedule.trim() && prompt.trim();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-8 py-6">
        <form
          class="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSave({
              name: name.trim(),
              schedule: schedule.trim(),
              prompt: prompt.trim(),
              skills,
              model: modelId,
              projectId,
              ...(Number(repeat) >= 1 ? { repeat: Math.floor(Number(repeat)) } : {}),
            });
          }}
        >
          {job === null && (
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-xs text-muted">Start from</span>
              {TASK_EXAMPLES.map((example) => (
                <button
                  key={example.name}
                  type="button"
                  class="focus-ring rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:text-ink"
                  onClick={() => {
                    setName(example.name);
                    setSchedule(example.schedule);
                    setPrompt(example.prompt);
                  }}
                >
                  {example.name}
                </button>
              ))}
            </div>
          )}
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            Name
            <input
              class={FIELD_CLASS}
              value={name}
              placeholder="Morning news"
              onInput={(event) => setName(event.currentTarget.value)}
            />
          </label>
          <div class="flex flex-col gap-1.5">
            <label class="flex flex-col gap-1.5 text-sm font-medium">
              When
              <input
                class={FIELD_CLASS}
                value={schedule}
                placeholder="every day 8am"
                onInput={(event) => setSchedule(event.currentTarget.value)}
              />
            </label>
            <div class="flex flex-wrap gap-1.5">
              {SCHEDULE_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  class="focus-ring rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:text-ink"
                  onClick={() => setSchedule(example)}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
          {watchedSubject !== null && (
            <div class="flex flex-col gap-1.5 text-sm">
              <p class="font-medium">Watching</p>
              <p class="rounded-xl border border-line bg-raised px-3.5 py-2.5 text-[15px]">
                {watchedSubject}
              </p>
              <p class="text-xs text-muted">
                You hear about a check only when something changed. To watch something else, start a
                new watch.
              </p>
            </div>
          )}
          {watchedSubject === null && (
            <>
              <label class="flex flex-col gap-1.5 text-sm font-medium">
                What to do
                <textarea
                  class={`${FIELD_CLASS} min-h-32 resize-y leading-6`}
                  value={prompt}
                  placeholder="Search for today's top technology headlines and summarise the five most important."
                  onInput={(event) => setPrompt(event.currentTarget.value)}
                />
              </label>
              <JobOptions
                repeat={repeat}
                skills={skills}
                installedSkills={installedSkills ?? []}
                runsCompleted={job?.runsCompleted ?? 0}
                onRepeat={setRepeat}
                onSkills={setSkills}
              />
            </>
          )}
          <div class="flex flex-col gap-1.5 text-sm font-medium">
            Model
            <ModelSelect overview={props.overview} modelId={modelId} onChange={setModelId} />
          </div>
          <ProjectSelect projects={props.projects} projectId={projectId} onChange={setProjectId} />
          {error && <p class="text-sm text-danger">{error}</p>}
          <div class="flex items-center gap-2">
            <button
              type="submit"
              class="focus-ring rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink disabled:opacity-30"
              disabled={!complete}
            >
              {job ? 'Save' : 'Add task'}
            </button>
            {job && (
              <button
                type="button"
                class="focus-ring ml-auto flex items-center gap-1.5 rounded-full px-3 py-2.5 text-sm text-danger"
                onClick={onDelete}
              >
                <Icon name="trash" class="size-4" />
                Delete
              </button>
            )}
          </div>
        </form>
        {job && (
          <section class="flex flex-col gap-3">
            <h2 class="text-xs font-medium tracking-wide text-muted uppercase">
              {watchedSubject === null ? 'Recent runs' : 'Recent checks'}
            </h2>
            {job.running && (
              <p class="flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-medium">
                <span class="dot-pulse size-2 shrink-0 rounded-full bg-accent" />
                <span class="min-w-0 flex-1">
                  {watchedSubject === null ? 'Running now' : 'Checking now'}
                </span>
                {job.runSessionId && (
                  <RunSessionLink sessionId={job.runSessionId} label="Watch it work" />
                )}
              </p>
            )}
            {!job.running && job.runSessionId && (
              <RunSessionLink sessionId={job.runSessionId} label="See how the latest run went" />
            )}
            {job.lastError && job.lastStatus === 'error' && (
              <p class="text-sm text-danger">{job.lastError}</p>
            )}
            <JobRuns runs={runs} onAsk={onAskRun} />
          </section>
        )}
      </div>
    </div>
  );
}
