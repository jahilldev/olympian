import { useEffect, useRef, useState } from 'preact/hooks';
import { CLOUD_MODELS_LABEL, LOCAL_MODELS_LABEL, type ModelChoice } from '../../model';
import { cloudChoices, cloudModel, cloudPriceLine, modelLabel } from '../../utility/model';
import { Icon } from '../Icon';

interface ModelPickerProps {
  choice: ModelChoice;
}

const GROUP_CLASS = 'px-3 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase';

/**
 * The model that answers from this device, and the others above it when opened, in two groups:
 * on this machine, and the cloud shortlist. A cloud model shows a globe, so a message is never
 * sent away from the machine unnoticed.
 */
export function ModelPicker({ choice }: ModelPickerProps) {
  const { overview, activeModel, onChoose } = choice;
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const cloudModels = cloudChoices(overview);
  const usesCloud = cloudModel(overview, activeModel) !== null;
  const rows = [
    ...(overview?.models ?? []).map((model) => ({
      id: model.id,
      label: model.id,
      detail: model.id === overview?.default ? 'Default' : null,
      group: LOCAL_MODELS_LABEL,
    })),
    ...cloudModels.map((model) => ({
      id: model.id,
      label: model.name,
      detail: cloudPriceLine(model),
      group: CLOUD_MODELS_LABEL,
    })),
  ];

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

  if (rows.length < 2) {
    return null;
  }

  return (
    <div ref={picker} class="relative min-w-0">
      <button
        type="button"
        class={`focus-ring flex h-9 max-w-[min(10rem,100%)] items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
          usesCloud ? 'bg-accent/10 text-accent' : 'text-muted hover:text-ink'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Model: ${modelLabel(overview, activeModel)}${usesCloud ? ', in the cloud' : ''}`}
        onClick={() => setOpen(!open)}
      >
        <Icon name={usesCloud ? 'globe' : 'chip'} class="size-4 shrink-0" />
        <span class="truncate">{modelLabel(overview, activeModel)}</span>
      </button>
      {open && (
        <ul
          role="listbox"
          class="absolute right-0 bottom-full z-20 mb-2 flex max-h-[60vh] w-72 max-w-[70vw] flex-col gap-0.5 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-lg"
        >
          {rows.map((row, rowIndex) => (
            <li key={row.id} role="option" aria-selected={row.id === activeModel}>
              {row.group !== rows[rowIndex - 1]?.group && <p class={GROUP_CLASS}>{row.group}</p>}
              <button
                type="button"
                class={`focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-raised ${
                  row.id === activeModel ? 'bg-raised' : ''
                }`}
                onClick={() => {
                  onChoose(row.id);
                  setOpen(false);
                }}
              >
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium">{row.label}</span>
                  {row.detail && (
                    <span class="block truncate text-xs text-muted">{row.detail}</span>
                  )}
                </span>
                {row.id === activeModel && (
                  <Icon name="check" class="size-4 shrink-0 text-accent" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
