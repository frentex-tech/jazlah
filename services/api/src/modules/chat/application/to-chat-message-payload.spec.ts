import { toChatMessagePayload } from './to-chat-message-payload';

describe('toChatMessagePayload', () => {
  it('writes the message for one user, with sentByMe and ISO times', () => {
    const view = {
      message: {
        id: 'm1',
        conversationId: 'c1',
        senderId: 'u1',
        clientMessageId: 'k1',
        type: 'image' as const,
        body: 'هذي صورة الحزمة',
        mediaId: 'f1',
        readAt: null,
        createdAt: new Date('2026-12-27T09:14:05.120Z'),
      },
      image: {
        url: 'https://s.test/f1',
        expiresAt: new Date('2026-12-27T09:19:05.120Z'),
        contentType: 'image/webp',
      },
    };
    expect(toChatMessagePayload(view, 'u1')).toEqual({
      id: 'm1',
      conversationId: 'c1',
      clientMessageId: 'k1',
      senderId: 'u1',
      sentByMe: true,
      type: 'image',
      body: 'هذي صورة الحزمة',
      image: {
        url: 'https://s.test/f1',
        expiresAt: '2026-12-27T09:19:05.120Z',
        contentType: 'image/webp',
      },
      readAt: null,
      createdAt: '2026-12-27T09:14:05.120Z',
    });
    expect(toChatMessagePayload(view, 'u2').sentByMe).toBe(false);
  });
});
