import en from './en.json';

/**
 * Tiny i18n helper. Phase 1 ships English only; FR and AR (with RTL) arrive in
 * phase 8. Keys are typed from en.json so a missing key is a compile error.
 */
export type MessageKey = keyof typeof en;

const messages: Record<MessageKey, string> = en;

export function t(key: MessageKey): string {
  return messages[key];
}
