import {
  CLOUD_SEARCH_LIMIT,
  OPENROUTER_KEY_VARIABLE,
  TOKENS_PER_PRICE_UNIT,
  type CloudModel,
} from './model.model.js';

/**
 * The catalogue models whose name or id has every word asked for, in the catalogue's own order,
 * which is newest first. No words asks for the newest.
 */
export function matchingCloudModels(catalogue: CloudModel[], query: string): CloudModel[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  return catalogue
    .filter((model) => {
      const searched = `${model.id} ${model.name}`.toLowerCase();

      return words.every((word) => searched.includes(word));
    })
    .slice(0, CLOUD_SEARCH_LIMIT);
}

/**
 * Hermes' .env with the OpenRouter key set to the one given, or with none when it is null. Every
 * other line is left as it was.
 */
export function withOpenRouterKey(envText: string, key: string | null): string {
  const otherLines = envText
    .split('\n')
    .filter((line) => !line.startsWith(`${OPENROUTER_KEY_VARIABLE}=`));
  const keptText = otherLines.join('\n').replace(/\n*$/, '\n');

  return key === null ? keptText : `${keptText}${OPENROUTER_KEY_VARIABLE}=${key}\n`;
}

/**
 * About what a cloud model charges for a reply, in US dollars: its list prices for what it read
 * and wrote. What OpenRouter bills can be less, since a prompt read again is often discounted.
 */
export function replyCost(
  model: CloudModel,
  usage: { inputTokens: number; outputTokens: number },
): number {
  return (
    (usage.inputTokens * model.inputPrice + usage.outputTokens * model.outputPrice) /
    TOKENS_PER_PRICE_UNIT
  );
}
