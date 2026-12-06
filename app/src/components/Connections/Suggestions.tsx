import type { ConnectionSuggestion } from '../../model';

interface SuggestionsProps {
  suggestions: ConnectionSuggestion[];
  chosenName: string | null;
  onChoose: (suggestion: ConnectionSuggestion) => void;
}

export function Suggestions({ suggestions, chosenName, onChoose }: SuggestionsProps) {
  return (
    <section class="flex flex-col gap-2">
      <h2 class="text-xs font-medium tracking-wide text-muted uppercase">Suggested</h2>
      <ul class="grid gap-2 sm:grid-cols-2">
        {suggestions.map((suggestion) => (
          <li key={suggestion.name}>
            <button
              type="button"
              class={`focus-ring flex h-full w-full flex-col gap-0.5 rounded-xl border bg-surface px-4 py-3 text-left transition-colors ${
                suggestion.name === chosenName ? 'border-accent' : 'border-line hover:border-muted'
              }`}
              aria-pressed={suggestion.name === chosenName}
              onClick={() => onChoose(suggestion)}
            >
              <span class="text-[15px] font-medium">{suggestion.name}</span>
              <span class="text-sm text-muted">{suggestion.description}</span>
              {suggestion.tokenHint && <span class="text-xs text-muted">Needs a token</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
