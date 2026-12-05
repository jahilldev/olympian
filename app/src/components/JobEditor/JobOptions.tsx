import type { Skill } from '../../model';
import { Icon } from '../Icon';

interface JobOptionsProps {
  /** The run limit as typed; empty runs for good. */
  repeat: string;
  skills: string[];
  installedSkills: Skill[];
  runsCompleted: number;
  onRepeat: (repeat: string) => void;
  onSkills: (skills: string[]) => void;
}

const FIELD_CLASS =
  'focus-ring rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted';

export function JobOptions(props: JobOptionsProps) {
  const { repeat, skills, installedSkills, runsCompleted, onRepeat, onSkills } = props;
  const addableSkills = installedSkills.filter((skill) => !skills.includes(skill.name));

  return (
    <details class="group" open={repeat !== '' || skills.length > 0}>
      <summary class="focus-ring flex cursor-pointer list-none items-center gap-1 self-start rounded-md py-0.5 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" class="size-3.5 transition-transform group-open:rotate-90" />
        Options
      </summary>
      <div class="flex flex-col gap-4 pt-3">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          Stop after
          <span class="flex items-center gap-2 font-normal text-muted">
            <input
              class={`${FIELD_CLASS} w-24 text-ink`}
              type="number"
              inputMode="numeric"
              min={1}
              max={1000}
              placeholder="Never"
              value={repeat}
              onInput={(event) => onRepeat(event.currentTarget.value)}
            />
            runs{runsCompleted > 0 && repeat !== '' && ` · ${runsCompleted} done`}
          </span>
        </label>
        <div class="flex flex-col gap-1.5">
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            Skills to load
            <select
              class={`${FIELD_CLASS} w-full font-normal ${addableSkills.length === 0 ? 'opacity-50' : ''}`}
              disabled={addableSkills.length === 0}
              value=""
              onChange={(event) => {
                if (event.currentTarget.value) {
                  onSkills([...skills, event.currentTarget.value]);
                }
              }}
            >
              <option value="">Add a skill</option>
              {addableSkills.map((skill) => (
                <option key={skill.name} value={skill.name}>
                  {skill.name}
                </option>
              ))}
            </select>
          </label>
          <ul class="flex flex-wrap gap-1.5 empty:hidden">
            {skills.map((skillName) => (
              <li key={skillName}>
                <button
                  type="button"
                  class="focus-ring flex items-center gap-1 rounded-full bg-raised py-1 pr-2 pl-3 text-xs"
                  aria-label={`Remove ${skillName}`}
                  onClick={() => onSkills(skills.filter((name) => name !== skillName))}
                >
                  {skillName}
                  <Icon name="close" class="size-3 text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
