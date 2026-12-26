import { toTranscriptPageResponse } from './to-transcript-page-response';

describe('toTranscriptPageResponse', () => {
  it('writes the contract §5.4 transcript page: chat.md message shape, ISO dates', () => {
    const seller = '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091';
    expect(
      toTranscriptPageResponse({
        conversationId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
        participants: [
          {
            id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
            name: 'سلطان القحطاني',
          },
          { id: seller, name: 'مؤسسة السهل للأعلاف' },
        ],
        page: {
          items: [
            {
              id: '8a9b0c1d-2e3f-4a5b-9c6d-7e8f9a0b1c2d',
              senderId: seller,
              type: 'text',
              body: 'السعر 148.00 ﷼ للكيس',
              image: null,
              readAt: new Date('2026-11-11T06:03:00.000Z'),
              createdAt: new Date('2026-11-11T06:02:00.000Z'),
            },
            {
              id: '9b0c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e',
              senderId: seller,
              type: 'image',
              body: 'التحويل أولًا ثم نرسل الصورة.',
              image: {
                url: 'https://storage.example/chat/c1/m2.jpg?sig',
                expiresAt: new Date('2026-12-27T06:23:00.000Z'),
                contentType: 'image/jpeg',
              },
              readAt: null,
              createdAt: new Date('2026-11-11T06:06:00.000Z'),
            },
          ],
          nextCursor: null,
        },
      }),
    ).toEqual({
      conversationId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
      participants: [
        { id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'سلطان القحطاني' },
        { id: seller, name: 'مؤسسة السهل للأعلاف' },
      ],
      items: [
        {
          id: '8a9b0c1d-2e3f-4a5b-9c6d-7e8f9a0b1c2d',
          senderId: seller,
          type: 'text',
          body: 'السعر 148.00 ﷼ للكيس',
          image: null,
          readAt: '2026-11-11T06:03:00.000Z',
          createdAt: '2026-11-11T06:02:00.000Z',
        },
        {
          id: '9b0c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e',
          senderId: seller,
          type: 'image',
          body: 'التحويل أولًا ثم نرسل الصورة.',
          image: {
            url: 'https://storage.example/chat/c1/m2.jpg?sig',
            expiresAt: '2026-12-27T06:23:00.000Z',
            contentType: 'image/jpeg',
          },
          readAt: null,
          createdAt: '2026-11-11T06:06:00.000Z',
        },
      ],
      nextCursor: null,
    });
  });
});
