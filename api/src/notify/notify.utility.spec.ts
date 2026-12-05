import { describe, expect, it } from 'vitest';
import { notificationBody } from './notify.utility.js';

describe('notificationBody', () => {
  it('reduces markdown to one plain line', () => {
    expect(notificationBody('## Weather\n\n**Rain** until [noon](https://example.com).')).toBe(
      'Weather Rain until noon.',
    );
  });

  it('drops code blocks and cuts a long reply at the limit', () => {
    const body = notificationBody(`Done.\n\`\`\`js\nconsole.log(1)\n\`\`\`\n${'word '.repeat(80)}`);

    expect(body.startsWith('Done. word')).toBe(true);
    expect(body.length).toBeLessThanOrEqual(160);
    expect(body.endsWith('…')).toBe(true);
  });
});
