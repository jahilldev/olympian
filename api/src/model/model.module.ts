import { Module } from '@nestjs/common';
import { ModelAppController } from './controllers/app.controller.js';
import { ModelConfig } from './model.config.js';
import { ModelService } from './model.service.js';
import { CloudCatalogueQuery } from './query/cloud-catalogue.openrouter.js';
import { CloudCreditQuery } from './query/cloud-credit.openrouter.js';
import { CloudKeyQuery } from './query/cloud-key.openrouter.js';
import { ModelListQuery } from './query/model-list.server.js';
import { ModelSpeedQuery } from './query/model-speed.server.js';
import { ModelStatusQuery } from './query/model-status.server.js';

@Module({
  controllers: [ModelAppController],
  providers: [
    ModelConfig,
    ModelService,
    ModelListQuery,
    ModelSpeedQuery,
    ModelStatusQuery,
    CloudCatalogueQuery,
    CloudCreditQuery,
    CloudKeyQuery,
  ],
  exports: [ModelConfig, ModelService],
})
export class ModelModule {}
