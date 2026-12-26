import type { ChatLanguage } from './chat-language.type';
import type { ChatMessage } from './chat-message.type';
import type { ChatPushContent } from './chat-push-content.type';
import { CHAT_PUSH_TEXTS } from './chat-push-texts.constants';
import { CHAT_SETTINGS } from './chat-settings.constants';

/**
 * A new message's push in the recipient's language (chat.md §10): the sender's name (or
 * «مستخدم جزلة») as the title; the text's first 100 characters, «📷 صورة», or
 * «📷 {caption}» (its first 100 characters) as the body. Counted in code points, so an
 * emoji is never cut in half.
 */
export function chatPushContentOf(
  message: ChatMessage,
  senderName: string | null,
  language: ChatLanguage,
): ChatPushContent {
  const title = senderName ?? CHAT_PUSH_TEXTS.unnamedSender[language];
  const text = message.body === null ? null : truncate(message.body);
  if (message.type === 'text') return { title, body: text ?? '' };
  return {
    title,
    body:
      text === null
        ? CHAT_PUSH_TEXTS.photo[language]
        : `${CHAT_PUSH_TEXTS.captionPrefix[language]}${text}`,
  };
}

function truncate(text: string): string {
  return [...text].slice(0, CHAT_SETTINGS.pushBodyLength).join('');
}
