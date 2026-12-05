import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { hermesSkillListSchema } from '../skills.schema.js';

@Injectable()
export class SkillListQuery {
  private readonly logger = new Logger(SkillListQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** Every skill installed in the profile, as Hermes orders them. */
  async getInstalled() {
    return this.normaliseResponse(await this.hermes.json('/v1/skills'));
  }

  private normaliseResponse(body: unknown) {
    const [list, errors] = parseSchema(hermesSkillListSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected skill list from Hermes: ${errors.join('; ')}`);
    }

    return (list?.data ?? []).map((skill) => ({
      name: skill.name,
      description: skill.description ?? '',
      category: skill.category ?? '',
    }));
  }
}
