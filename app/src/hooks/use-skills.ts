import { useEffect, useState } from 'preact/hooks';
import type { Skill } from '../model';
import { listSkills } from '../service';

/** The skills installed for the assistant; null while they load. */
export function useSkills() {
  const [skills, setSkills] = useState<Skill[] | null>(null);

  useEffect(() => {
    void listSkills().then(({ data }) => setSkills(data ?? []));
  }, []);

  return skills;
}
