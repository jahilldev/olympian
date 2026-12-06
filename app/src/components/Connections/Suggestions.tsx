import { useState } from 'preact/hooks';
import { SUGGESTIONS_SHOWN, type ConnectionSuggestion } from '../../model';
import { shownSuggestions, suggestionNeeds } from '../../utility/connections';

interface SuggestionsProps {
  suggestions: ConnectionSuggestion[];
  chosenName: string | null;
  onChoose: (suggestion: ConnectionSuggestion) => void;
}

export function Suggestions({ suggestions, chosenName, onChoose }: SuggestionsProps) {
  const [search, setSearch] = useState('');
  const shown = shownSuggestions(suggestions, search, SUGGESTIONS_SHOWN);

  return (
    <section class="flex flex-col gap-2">
      <h2 class="text-xs font-medium tracking-wide text-muted uppercase">Suggested</h2>
      <input
        class="focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted"
        type="search"
        placeholder={`Search ${suggestions.length} services`}
        aria-label="Search the suggested services"
        value={search}
        onInput={(event) => setSearch(event.currentTarget.value)}
      />
      {shown.length === 0 && <p class="text-sm text-muted">Nothing suggested matches that.</p>}
      <ul class="grid gap-2 sm:grid-cols-2">
        {shown.map((suggestion) => {
          const needs = suggestionNeeds(suggestion);

          return (
            <li key={suggestion.name}>
              <button
                type="button"
                class={`focus-ring flex h-full w-full flex-col gap-0.5 rounded-xl border bg-surface px-4 py-3 text-left transition-colors ${
                  suggestion.name === chosenName
                    ? 'border-accent'
                    : 'border-line hover:border-muted'
                }`}
                aria-pressed={suggestion.name === chosenName}
                onClick={() => onChoose(suggestion)}
              >
                <span class="text-[15px] font-medium">{suggestion.name}</span>
                <span class="text-sm text-muted">{suggestion.description}</span>
                {needs && <span class="text-xs text-accent">{needs}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
