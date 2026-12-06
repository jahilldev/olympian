import type { ConnectionSuggestion } from '../model';

/**
 * The suggested services to show: the first few until something is typed, then every one whose
 * name or description has what was typed.
 */
export function shownSuggestions(
  suggestions: ConnectionSuggestion[],
  search: string,
  limit: number,
): ConnectionSuggestion[] {
  const sought = search.trim().toLowerCase();

  if (!sought) {
    return suggestions.slice(0, limit);
  }

  return suggestions.filter((suggestion) =>
    `${suggestion.name} ${suggestion.description}`.toLowerCase().includes(sought),
  );
}

/** How a suggested service is connected, in a few words; null when an address is all it takes. */
export function suggestionNeeds(suggestion: ConnectionSuggestion): string | null {
  if (suggestion.client) {
    return 'Sign in, after a one-time setup';
  }

  if (suggestion.signIn) {
    return 'Sign in';
  }

  return suggestion.tokenHint ? 'Needs a token' : null;
}
