import type { Project } from '../../model';
import { Icon } from '../Icon';

interface SessionProjectsProps {
  projects: Project[];
  /** The project the chat is in; null when it is in none. */
  projectId: string | null;
  onBack: () => void;
  /** Called with the project it is moved into, or null to take it out of its project. */
  onMove: (projectId: string | null) => void;
}

const CHOICE_CLASS =
  'focus-ring flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-raised';

/** The projects a chat can be moved into, in place of the menu's actions. */
export function SessionProjects({ projects, projectId, onBack, onMove }: SessionProjectsProps) {
  const places = [{ id: null, name: 'No project' }, ...projects];

  return (
    <>
      <button type="button" role="menuitem" class={`${CHOICE_CLASS} text-muted`} onClick={onBack}>
        <Icon name="back" class="size-4 shrink-0" />
        Move to
      </button>
      <div class="my-1 border-t border-line" />
      <div class="flex max-h-64 flex-col overflow-y-auto">
        {places.map((place) => (
          <button
            key={place.id ?? ''}
            type="button"
            role="menuitemradio"
            aria-checked={place.id === projectId}
            class={CHOICE_CLASS}
            onClick={() => onMove(place.id)}
          >
            <Icon name={place.id === null ? 'chat' : 'folder'} class="size-4 shrink-0 text-muted" />
            <span class="min-w-0 flex-1 truncate">{place.name}</span>
            {place.id === projectId && <Icon name="check" class="size-4 shrink-0 text-accent" />}
          </button>
        ))}
      </div>
    </>
  );
}
