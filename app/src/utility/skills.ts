import type { Skill } from '../model';

/** Skills whose name or description holds the search words, gathered under their categories in order. */
export function skillsByCategory(skills: Skill[], search: string): [string, Skill[]][] {
  const searchWords = search.trim().toLowerCase();
  const categories = new Map<string, Skill[]>();

  for (const skill of skills) {
    if (searchWords && !`${skill.name} ${skill.description}`.toLowerCase().includes(searchWords)) {
      continue;
    }

    const category = skill.category || 'other';

    categories.set(category, [...(categories.get(category) ?? []), skill]);
  }

  return [...categories.entries()];
}
