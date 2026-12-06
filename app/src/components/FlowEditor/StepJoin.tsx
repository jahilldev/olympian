import { Icon } from '../Icon';

interface StepJoinProps {
  /** Left out where no step can be added: the flow is full. */
  onAdd?: () => void;
}

/** The line from one card of a flow down to the next, with the place to put a step between them. */
export function StepJoin({ onAdd }: StepJoinProps) {
  return (
    <div class="flex flex-col items-center" aria-hidden={onAdd ? undefined : 'true'}>
      <span class="h-3 w-px bg-line" />
      {onAdd && (
        <button
          type="button"
          class="focus-ring flex size-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-accent/50 hover:text-ink"
          aria-label="Add a step here"
          onClick={onAdd}
        >
          <Icon name="plus" class="size-4" />
        </button>
      )}
      <span class="h-3 w-px bg-line" />
    </div>
  );
}
