import type { ChatMessage } from './chat-message.type';
import { chatPushContentOf } from './chat-push-content-of';

const MESSAGE: ChatMessage = {
  id: 'm1',
  conversationId: 'c1',
  senderId: 'u1',
  clientMessageId: 'k1',
  type: 'text',
  body: 'مرحبا',
  mediaId: null,
  readAt: null,
  createdAt: new Date('2026-12-27T09:14:05.120Z'),
};

describe('chatPushContentOf', () => {
  it('titles with the name or «مستخدم جزلة», and cuts a text at 100 code points', () => {
    expect(chatPushContentOf(MESSAGE, 'محمد', 'ar')).toEqual({
      title: 'محمد',
      body: 'مرحبا',
    });
    expect(chatPushContentOf(MESSAGE, null, 'en').title).toBe('Jazlah user');
    const emoji = chatPushContentOf(
      { ...MESSAGE, body: '😀'.repeat(120) },
      null,
      'ar',
    );
    expect([...emoji.body]).toHaveLength(100);
  });

  it('shows a photo, with its caption when it has one', () => {
    const image = {
      ...MESSAGE,
      type: 'image' as const,
      mediaId: 'f1',
      body: null,
    };
    expect(chatPushContentOf(image, null, 'ar').body).toBe('📷 صورة');
    expect(chatPushContentOf(image, null, 'en').body).toBe('📷 Photo');
    expect(
      chatPushContentOf({ ...image, body: 'الحزمة' }, null, 'ar').body,
    ).toBe('📷 الحزمة');
  });
});
