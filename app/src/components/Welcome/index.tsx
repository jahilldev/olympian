import { STARTER_PROMPTS } from '../../model';

interface WelcomeProps {
  /** The project the chat will be in, when it is started from one. */
  projectName: string | null;
  onPick: (prompt: string) => void;
}

export function Welcome({ projectName, onPick }: WelcomeProps) {
  return (
    <div class="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-6 px-2 py-6 text-center">
      <img src="/icons/icon.svg" alt="" class="size-20 drop-shadow-lg" />
      <div class="flex flex-col gap-1.5">
        <h1 class="font-display text-3xl tracking-tight">What can I do for you?</h1>
        {projectName ? (
          <p class="text-sm text-muted">
            A new chat in <span class="font-medium text-ink">{projectName}</span>. It knows the
            project's instructions and notes, and keeps its files in the project's folder.
          </p>
        ) : (
          <p class="text-sm text-muted">
            I can search the web, use a browser, look at images, write and run scripts, and do
            things on a schedule.
          </p>
        )}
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
