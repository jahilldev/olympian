import type { Connection, Project } from '../../model';
import { usedInToggled, usedSomewhere } from '../../utility/connections';
import { CheckOption } from '../CheckOption';

interface UsedInProps {
  usedIn: Connection['usedIn'];
  projects: Project[];
  working: boolean;
  onChange: (usedIn: Connection['usedIn']) => void;
}

function placeClass(used: boolean): string {
  return `focus-ring rounded-full border px-3 py-1 text-xs transition-colors disabled:opacity-40 ${
    used ? 'border-accent bg-accent/15 text-ink' : 'border-line text-muted hover:border-muted'
  }`;
}

/** Where an account may be used: everywhere, or chats outside any project and each project by itself. */
export function UsedIn({ usedIn, projects, working, onChange }: UsedInProps) {
  const used = usedSomewhere(
    usedIn,
    projects.map((project) => project.id),
  );

  return (
    <div class="flex flex-col gap-1.5">
      <p class={`text-xs ${used ? 'text-muted' : 'text-danger'}`}>
        {used ? 'Used in' : 'Not used anywhere yet. Choose where the assistant may use it:'}
      </p>
      <CheckOption
        title="Everywhere"
        description="Every chat, flow and scheduled task, in projects you make later too."
        checked={usedIn.everywhere}
        disabled={working}
        onToggle={() => onChange({ ...usedIn, everywhere: !usedIn.everywhere })}
      />
      <div class={`flex flex-wrap gap-1.5 ${usedIn.everywhere ? 'hidden' : ''}`}>
        <button
          type="button"
          class={placeClass(usedIn.general)}
          aria-pressed={usedIn.general}
          disabled={working}
          onClick={() => onChange(usedInToggled(usedIn, null))}
        >
          Chats outside a project
        </button>
        {projects.map((project) => (
          <button
            key={project.id}
            type="button"
            class={placeClass(usedIn.projectIds.includes(project.id))}
            aria-pressed={usedIn.projectIds.includes(project.id)}
            disabled={working}
            onClick={() => onChange(usedInToggled(usedIn, project.id))}
          >
            {project.name}
          </button>
        ))}
      </div>
    </div>
  );
}
