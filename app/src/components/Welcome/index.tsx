import { STARTER_PROMPTS } from '../../model';

interface WelcomeProps {
  onPick: (prompt: string) => void;
}

export function Welcome({ onPick }: WelcomeProps) {
  return (
    <div class="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-6 px-2 text-center">
      <img src="/icons/icon.svg" alt="" class="size-20 drop-shadow-lg" />
      <div class="flex flex-col gap-1.5">
        <h1 class="font-display text-3xl tracking-tight">What can I do for you?</h1>
        <p class="text-sm text-muted">
          I can search the web, use a browser, look at images, write and run scripts, and do things
          on a schedule.
        </p>
      </div>
      <ul class="flex w-full flex-col gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <li key={prompt}>
            <button
              type="button"
              class="focus-ring w-full rounded-xl border border-line bg-surface px-4 py-3 text-left text-sm transition-colors hover:border-accent/50"
              onClick={() => onPick(prompt)}
            >
              {prompt}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
