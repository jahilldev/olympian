import { Link } from 'wouter-preact';
import { PROJECT_NAME_MAX_LENGTH, type Project } from '../../model';
import { projectAddress } from '../../utility/projects';
import { Icon } from '../Icon';

interface ProjectListProps {
  projects: Project[];
  activeProjectId: string | null;
  /** Whether the field that names a new project is open. */
  naming: boolean;
  onStartNaming: () => void;
  onTogglePinned: (project: Project) => void;
  /** Called with the new project's name, or an empty string when naming was abandoned. */
  onName: (name: string) => void;
}

export function ProjectList(props: ProjectListProps) {
  const { projects, activeProjectId, naming } = props;

  return (
    <section class="flex flex-col">
      <div class="flex items-center px-3 pt-5 pb-1.5">
        <h2 class="flex-1 text-xs font-medium tracking-wide text-muted uppercase">Projects</h2>
        <button
          type="button"
          class="focus-ring -my-1 rounded-md p-1 text-muted hover:text-ink"
          aria-label="New project"
          onClick={props.onStartNaming}
        >
          <Icon name="plus" class="size-4" />
        </button>
      </div>
      {naming && (
        <form
          class="pb-1"
          onSubmit={(event) => {
            event.preventDefault();
            props.onName(new FormData(event.currentTarget).get('name')?.toString().trim() ?? '');
          }}
        >
          <input
            name="name"
            class="focus-ring w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm"
            aria-label="Project name"
            placeholder="Name the project"
            maxLength={PROJECT_NAME_MAX_LENGTH}
            ref={(input) => input?.focus()}
            onBlur={(event) => props.onName(event.currentTarget.value.trim())}
            onKeyDown={(event) => event.key === 'Escape' && props.onName('')}
          />
        </form>
      )}
      {projects.length === 0 && !naming && (
        <p class="px-3 py-1.5 text-sm text-muted">
          Chats that share instructions, files and notes.
        </p>
      )}
      <ul class="flex flex-col gap-0.5">
        {projects.map((project) => (
          <li key={project.id} class="group relative">
            <Link
              href={projectAddress(project.id)}
              class={`focus-ring flex items-center gap-2.5 rounded-lg px-3 py-2 pr-9 text-sm transition-colors hover:bg-raised ${
                project.id === activeProjectId ? 'bg-raised text-ink' : 'text-ink/80'
              }`}
            >
              <Icon name="folder" class="size-4 shrink-0 text-accent" />
              <span class="min-w-0 flex-1 truncate">{project.name}</span>
              {project.chats > 0 && (
                <span class="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-line/70 px-1.5 text-[11px] leading-none text-muted tabular-nums">
                  {project.chats}
                </span>
              )}
            </Link>
            <button
              type="button"
              class={`focus-ring absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1.5 hover:text-ink group-hover:block focus-visible:block [@media(hover:none)]:block ${
                project.pinned ? 'block text-accent' : 'hidden text-muted'
              }`}
              aria-label={
                project.pinned ? `Unpin ${project.name}` : `Pin ${project.name} to the top`
              }
              aria-pressed={project.pinned}
              onClick={() => props.onTogglePinned(project)}
            >
              <Icon name="pin" class="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
