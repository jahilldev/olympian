import { describe, expect, it } from 'vitest';
import type { ModelOverview } from '../model';
import { modelSummary } from './model';

const overview: ModelOverview = {
  reachable: true,
  default: 'large',
  models: [
    { id: 'small', loaded: false, busy: false },
    { id: 'large', loaded: true, busy: true },
  ],
};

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
