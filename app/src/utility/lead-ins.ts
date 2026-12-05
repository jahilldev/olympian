import { LEAD_IN_PATTERN } from '../model';

/**
 * Makes the label a line opens with bold ("Sources: …", "Why it matters: …"), so a reply
 * written as plain paragraphs can still be scanned. Every line counts, since a line break in a
 * reply is drawn as one. Lines inside a code fence are left alone: there a label and a colon is
 * code.
 */
export function withLeadIns(markdown: string): string {
  let insideFence = false;

  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        insideFence = !insideFence;
      }

      return insideFence ? line : line.replace(LEAD_IN_PATTERN, '**$1:** ');
    })
    .join('\n');
}
