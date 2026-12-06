import type { Project } from '../../model';
import { Icon } from '../Icon';

interface ProjectSelectProps {
  projects: Project[];
  projectId: string | null;
  onChange: (projectId: string | null) => void;
}

/** Which project something works in, or none. */
export function ProjectSelect({ projects, projectId, onChange }: ProjectSelectProps) {
  return (
    <label class="flex items-center gap-2 px-1 text-sm text-muted">
      <Icon name="folder" class="size-4 shrink-0" />
      <select
        class="focus-ring min-w-0 rounded-md bg-transparent py-1 text-sm text-ink"
        aria-label="Project"
        value={projectId ?? ''}
        onChange={(event) => onChange(event.currentTarget.value || null)}
      >
        <option value="">No project</option>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
    </label>
  );
}
