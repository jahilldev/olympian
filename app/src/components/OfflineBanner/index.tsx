import { Icon } from '../Icon';

/** Shown across the top while the assistant cannot be reached; the app keeps trying by itself. */
export function OfflineBanner() {
  return (
    <p
      role="status"
      class="flex items-center justify-center gap-2.5 border-b border-accent/30 bg-accent/10 px-4 py-2 text-sm font-medium text-accent"
    >
      <Icon name="offline" class="size-4.5 shrink-0" />
      Offline, reconnecting
      <span class="flex gap-1" aria-hidden="true">
        <span class="dot-pulse size-1 rounded-full bg-accent" />
        <span class="dot-pulse size-1 rounded-full bg-accent [animation-delay:200ms]" />
        <span class="dot-pulse size-1 rounded-full bg-accent [animation-delay:400ms]" />
      </span>
    </p>
  );
}
