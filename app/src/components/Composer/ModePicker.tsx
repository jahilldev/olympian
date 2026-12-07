import { useEffect, useRef, useState } from 'preact/hooks';
import { REPLY_MODE_CHOICES, type ReplyMode } from '../../model';
import { Icon } from '../Icon';

interface ModePickerProps {
  mode: ReplyMode | null;
  /** The project's default, which is not marked out; null is Standard. */
  defaultMode: ReplyMode | null;
  onPick: (mode: ReplyMode | null) => void;
}

/** How much work the next reply is worth: the choice in force, and the others above it when opened. */
export function ModePicker({ mode, defaultMode, onPick }: ModePickerProps) {
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const current =
    REPLY_MODE_CHOICES.find((choice) => choice.mode === mode) ?? REPLY_MODE_CHOICES[0];

  useEffect(() => {
    if (!open) {
      return;
    }

    const closeWhenOutside = (event: PointerEvent) => {
      if (!picker.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeWhenOutside);

    return () => document.removeEventListener('pointerdown', closeWhenOutside);
  }, [open]);

  return (
    <div ref={picker} class="relative mr-auto">
      <button
        type="button"
        class={`focus-ring flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
          mode === defaultMode ? 'text-muted hover:text-ink' : 'text-accent'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`How to answer: ${current.label}`}
        onClick={() => setOpen(!open)}
      >
        <Icon name={current.icon} class="size-4" />
        {current.label}
      </button>
      {open && (
        <ul
          role="listbox"
          class="absolute bottom-full left-0 z-20 mb-2 flex w-72 max-w-[80vw] flex-col gap-0.5 rounded-2xl border border-line bg-surface p-1.5 shadow-lg"
        >
          {REPLY_MODE_CHOICES.map((choice) => (
            <li key={choice.label} role="option" aria-selected={choice.mode === mode}>
              <button
                type="button"
                class={`focus-ring flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-raised ${
                  choice.mode === mode ? 'bg-raised' : ''
                }`}
                onClick={() => {
                  onPick(choice.mode);
                  setOpen(false);
                }}
              >
                <Icon
                  name={choice.icon}
                  class={`mt-0.5 size-4 shrink-0 ${choice.mode === mode ? 'text-accent' : 'text-muted'}`}
                />
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-medium">{choice.label}</span>
                  <span class="block text-xs text-muted">{choice.hint}</span>
                </span>
                {choice.mode === mode && <Icon name="check" class="mt-0.5 size-4 text-accent" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
