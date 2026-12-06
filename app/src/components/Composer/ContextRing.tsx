import { useEffect, useRef, useState } from 'preact/hooks';
import { CONTEXT_RING_RADIUS, type ContextUse } from '../../model';
import { contextLevel, contextSummary } from '../../utility/context';

interface ContextRingProps {
  context: ContextUse;
  onCompact: (thorough: boolean) => void;
}

const CIRCUMFERENCE = 2 * Math.PI * CONTEXT_RING_RADIUS;

const LEVEL_CLASS = { roomy: 'text-ok', filling: 'text-accent', full: 'text-danger' };

/**
 * How full the model's context is, as a ring that fills. Opened, it says the figure and offers
 * to make the chat shorter: its earlier turns replaced with a summary the model writes.
 */
export function ContextRing({ context, onCompact }: ContextRingProps) {
  const [open, setOpen] = useState(false);
  const ring = useRef<HTMLDivElement>(null);
  const share = context.share ?? 0;

  useEffect(() => {
    if (!open) {
      return;
    }

    const closeWhenOutside = (event: PointerEvent) => {
      if (!ring.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeWhenOutside);

    return () => document.removeEventListener('pointerdown', closeWhenOutside);
  }, [open]);

  const compact = (thorough: boolean) => {
    onCompact(thorough);
    setOpen(false);
  };

  return (
    <div ref={ring} class="relative">
      <button
        type="button"
        class={`focus-ring grid size-9 place-items-center rounded-full transition-colors hover:bg-raised ${LEVEL_CLASS[contextLevel(share)]}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={contextSummary(context)}
        onClick={() => setOpen(!open)}
      >
        <svg
          viewBox="0 0 24 24"
          class={`size-[18px] -rotate-90 ${context.compacting ? 'animate-spin' : ''}`}
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r={CONTEXT_RING_RADIUS}
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            class="opacity-20"
          />
          <circle
            cx="12"
            cy="12"
            r={CONTEXT_RING_RADIUS}
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-dasharray={CIRCUMFERENCE}
            stroke-dashoffset={CIRCUMFERENCE * (1 - (context.compacting ? 0.25 : share))}
            class="transition-[stroke-dashoffset] duration-500"
          />
        </svg>
      </button>
      {open && (
        <div
          role="dialog"
          class="absolute bottom-full left-0 z-20 mb-2 flex w-72 max-w-[80vw] flex-col gap-2 rounded-2xl border border-line bg-surface p-3.5 shadow-lg"
        >
          <p class="text-sm font-medium">{contextSummary(context)}</p>
          <p class="text-xs leading-5 text-muted">
            Replaces earlier turns with a summary. Thorough keeps more detail and takes about three
            times as long.
          </p>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="focus-ring rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink disabled:opacity-30"
              disabled={!context.compactable}
              onClick={() => compact(false)}
            >
              {context.compacting ? 'Making it shorter' : 'Make it shorter'}
            </button>
            {!context.compacting && (
              <button
                type="button"
                class="focus-ring rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-accent/50 disabled:opacity-30"
                disabled={!context.compactable}
                onClick={() => compact(true)}
              >
                Thorough
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
