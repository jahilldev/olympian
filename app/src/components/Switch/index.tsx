interface SwitchProps {
  label: string;
  on: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

export function Switch({ label, on, disabled, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      class={`focus-ring relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
        on ? 'bg-accent' : 'bg-line'
      }`}
      onClick={onToggle}
    >
      <span
        class={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${
          on ? 'translate-x-5' : ''
        }`}
      />
    </button>
  );
}
