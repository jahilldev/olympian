import { NOTIFICATION_BODY_LENGTH } from './notify.model.js';

/** Markdown reduced to one plain line short enough for a lock screen. */
export function notificationBody(markdown: string): string {
  const plainText = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (plainText.length <= NOTIFICATION_BODY_LENGTH) {
    return plainText;
  }

  return `${plainText.slice(0, NOTIFICATION_BODY_LENGTH - 1).trimEnd()}…`;
}
