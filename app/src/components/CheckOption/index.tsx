interface CheckOptionProps {
  title: string;
  /** One sentence saying what ticking it does. */
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

/** A setting that is on or off: a checkbox, what it is called, and a line saying what it does. */
export function CheckOption({ title, description, checked, disabled, onToggle }: CheckOptionProps) {
  return (
    <label class="flex cursor-pointer items-start gap-2.5">
      <input
        type="checkbox"
        class="mt-0.5 size-4 shrink-0 accent-accent"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
      />
      <span class="flex min-w-0 flex-col gap-0.5">
        <span class="text-sm">{title}</span>
        <span class="text-xs text-muted">{description}</span>
      </span>
    </label>
  );
}
