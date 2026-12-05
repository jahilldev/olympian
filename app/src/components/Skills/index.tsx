import { useState } from 'preact/hooks';
import { useSkills } from '../../hooks/use-skills';
import { skillsByCategory } from '../../utility/skills';
import { BackLink } from '../BackLink';
import { Icon } from '../Icon';

export function Skills() {
  const skills = useSkills();
  const [search, setSearch] = useState('');
  const categories = skillsByCategory(skills ?? [], search);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          Know-how Achilles loads when a task calls for it. Name one in a message to use it, or
          attach it to a scheduled task.
        </p>
        <label class="flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-muted focus-within:border-accent/60">
          <Icon name="search" class="size-4 shrink-0" />
          <input
            type="search"
            class="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:text-muted"
            placeholder="Search skills"
            aria-label="Search skills"
            value={search}
            onInput={(event) => setSearch(event.currentTarget.value)}
          />
        </label>
        {skills && categories.length === 0 && <p class="text-sm text-muted">No skills match.</p>}
        {categories.map(([category, categorySkills]) => (
          <section key={category} class="flex flex-col gap-2">
            <h2 class="px-1 text-xs font-medium tracking-wide text-muted uppercase">
              {category.replace(/[-_]/g, ' ')}
            </h2>
            <ul class="divide-y divide-line rounded-xl border border-line bg-surface">
              {categorySkills.map((skill) => (
                <li key={skill.name} class="px-4 py-3">
                  <p class="text-[15px] font-medium">{skill.name}</p>
                  <p class="line-clamp-2 text-sm text-muted">{skill.description}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
