import type { ChatLanguage } from './chat-language.type';

/**
 * The words of a chat push (chat.md §10), per app language: the title when the sender has
 * no name, and the body of an image ("📷 Photo", or "📷 " before its caption).
 */
export const CHAT_PUSH_TEXTS = {
  unnamedSender: { ar: 'مستخدم جزلة', en: 'Jazlah user' },
  photo: { ar: '📷 صورة', en: '📷 Photo' },
  captionPrefix: { ar: '📷 ', en: '📷 ' },
} as const satisfies Readonly<
  Record<string, Readonly<Record<ChatLanguage, string>>>
>;
