import { useState } from 'preact/hooks';
import {
  WATCH_EXAMPLES,
  WATCH_SCHEDULE_EXAMPLES,
  type ModelOverview,
  type Project,
  type WatchInput,
} from '../../model';
import { ModelSelect } from '../ModelSelect';
import { ProjectSelect } from '../ProjectSelect';

interface WatchEditorProps {
  /** The models there are to do the checks; null while the model server is being asked. */
  overview: ModelOverview | null;
  projects: Project[];
  /** The project the watch starts in; null for none. */
  projectId: string | null;
  error: string | null;
  onSave: (watch: WatchInput) => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted';

const CHIP_CLASS =
  'focus-ring rounded-full border border-line px-2.5 py-1 text-left text-xs text-muted hover:text-ink';

/** A new watch: what to keep an eye on, and how often to look. */
export function WatchEditor({ overview, projects, error, onSave, ...props }: WatchEditorProps) {
  const [subject, setSubject] = useState('');
  const [schedule, setSchedule] = useState(WATCH_SCHEDULE_EXAMPLES[2]);
  const [modelId, setModelId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState(props.projectId);
  const complete = subject.trim() && schedule.trim();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <form
        class="mx-auto flex max-w-2xl flex-col gap-4 py-6"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            subject: subject.trim(),
            schedule: schedule.trim(),
            model: modelId,
            projectId,
          });
        }}
      >
        <p class="text-sm text-muted">
          Olympian checks on a schedule, remembers what it found, and tells you only when something
          has changed.
        </p>
        <div class="flex flex-col gap-1.5">
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            What to watch
            <textarea
              class={`${FIELD_CLASS} min-h-24 resize-y leading-6`}
              value={subject}
              placeholder="A price, a page, a release, a piece of news"
              onInput={(event) => setSubject(event.currentTarget.value)}
            />
          </label>
          <div class="flex flex-wrap gap-1.5">
            {WATCH_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                class={CHIP_CLASS}
                onClick={() => setSubject(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            How often
            <input
              class={FIELD_CLASS}
              value={schedule}
              onInput={(event) => setSchedule(event.currentTarget.value)}
            />
          </label>
          <div class="flex flex-wrap gap-1.5">
            {WATCH_SCHEDULE_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                class={CHIP_CLASS}
                onClick={() => setSchedule(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </div>
        <div class="flex flex-col gap-1.5 text-sm font-medium">
          Model
          <ModelSelect overview={overview} modelId={modelId} onChange={setModelId} />
        </div>
        <ProjectSelect projects={projects} projectId={projectId} onChange={setProjectId} />
        {error && <p class="text-sm text-danger">{error}</p>}
        <div>
          <button
            type="submit"
            class="focus-ring rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink disabled:opacity-30"
            disabled={!complete}
          >
            Start watching
          </button>
        </div>
      </form>
    </div>
  );
}
