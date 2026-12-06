import { describe, expect, it } from 'vitest';
import type { ModelOverview } from '../model';
import {
  cloudChoices,
  cloudModel,
  cloudPriceLine,
  costLine,
  modelLabel,
  modelSummary,
  waitingLabel,
} from './model';

const overview: ModelOverview = {
  reachable: true,
  default: 'large',
  contextTokens: 131072,
  models: [
    { id: 'small', loaded: false, busy: false },
    { id: 'large', loaded: true, busy: true },
  ],
  cloud: {
    connected: true,
    models: [
      {
        id: 'anthropic/claude-sonnet-4.5',
        name: 'Claude Sonnet 4.5',
        contextTokens: 200_000,
        inputPrice: 3,
        outputPrice: 15,
      },
    ],
  },
};

describe('cloud models', () => {
  const disconnected = { ...overview, cloud: { ...overview.cloud, connected: false } };

  it('are offered only while a key is saved', () => {
    expect(cloudChoices(overview)).toHaveLength(1);
    expect(cloudChoices(disconnected)).toEqual([]);
    expect(cloudModel(disconnected, 'anthropic/claude-sonnet-4.5')).toBeNull();
  });

  it('go by their own name, and local models by their id', () => {
    expect(modelLabel(overview, 'anthropic/claude-sonnet-4.5')).toBe('Claude Sonnet 4.5');
    expect(modelLabel(overview, 'large')).toBe('large');
    expect(modelSummary(overview, 'anthropic/claude-sonnet-4.5')).toBe(
      'Claude Sonnet 4.5 · OpenRouter',
    );
  });

  it('say what they charge, and what a reply cost', () => {
    expect(cloudPriceLine(overview.cloud.models[0])).toBe('$3 in · $15 out per million tokens');
    expect(cloudPriceLine({ ...overview.cloud.models[0], inputPrice: 0, outputPrice: 0 })).toBe(
      'Free',
    );
    expect(costLine(0.0124)).toBe('$0.012');
    expect(costLine(0.0002)).toBe('under $0.001');
  });
});

describe('modelSummary', () => {
  it('names the model in use and what it is doing', () => {
    expect(modelSummary(overview, 'large')).toBe('large · Answering now');
    expect(modelSummary(overview, 'small')).toBe('small · Not loaded');
  });

  it('says so when the server is down or has not answered yet', () => {
    expect(modelSummary(null, null)).toBe('Checking');
    expect(modelSummary({ ...overview, reachable: false }, 'large')).toBe(
      'The model server is not answering',
    );
  });
});

describe('waitingLabel', () => {
  it('says the model is loading when the one that answers is not in memory', () => {
    expect(waitingLabel(overview, 'small')).toBe('Loading small');
  });

  it('says working when it is loaded, unknown, or the server has not answered', () => {
    expect(waitingLabel(overview, 'large')).toBe('Working');
    expect(waitingLabel(overview, 'missing')).toBe('Working');
    expect(waitingLabel(null, 'small')).toBe('Working');
  });
});
