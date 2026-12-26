import { ErrorCode } from '@common/errors/error-code.enum';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  CLIENT_ID,
  openListing,
  refusal,
  SELLER,
  STRANGER,
  text,
} from './chat-test-kit.fake';

describe('SendChatMessageUseCase', () => {
  it('stores a text, emits chat.message to both rooms with their own sentByMe, and queues the push', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);

    const view = await kit.send.execute(
      text(BUYER, conversation.id, 'السلام عليكم', CLIENT_ID),
    );

    expect(view.message).toMatchObject({
      senderId: BUYER,
      body: 'السلام عليكم',
      createdAt: CHAT_NOW,
    });
    expect(kit.conversations.locked).toEqual([conversation.id]);
    expect(
      (await kit.conversations.findById(conversation.id))?.lastMessageAt,
    ).toEqual(CHAT_NOW);
    expect(
      kit.emits.map((e) => [
        e.room,
        e.event,
        (e.payload as { message: { sentByMe: boolean } }).message.sentByMe,
      ]),
    ).toEqual([
      [`user:${BUYER}`, REALTIME_EVENTS.chatMessage, true],
      [`user:${SELLER}`, REALTIME_EVENTS.chatMessage, false],
    ]);
    expect(kit.pushQueue.messageIds).toEqual([view.message.id]);
  });

  it('answers a repeat of the client id with the stored message, uncounted, unannounced, even after a block, an expiry or the limit', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const first = await kit.send.execute(
      text(BUYER, conversation.id, 'أول', CLIENT_ID),
    );
    kit.emits.length = 0;
    await kit.blocks.create(SELLER, BUYER, kit.clock.now());
    kit.contexts.clear();
    kit.limit.counts.set(BUYER, 1000);

    const repeat = await kit.send.execute(
      text(BUYER, conversation.id, 'نص آخر', CLIENT_ID),
    );

    expect(repeat.message).toEqual(first.message);
    expect(kit.messages.rows).toHaveLength(1);
    expect(kit.emits).toEqual([]);
    expect(kit.pushQueue.messageIds).toHaveLength(1);
    expect(kit.limit.counts.get(BUYER)).toBe(1000);
  });

  it('checks in order: participant, USER_BLOCKED, CONVERSATION_READ_ONLY (deactivated before unavailable), the rate limit', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    expect(
      await refusal(kit.send.execute(text(STRANGER, conversation.id, 'x'))),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });

    await kit.blocks.create(BUYER, SELLER, kit.clock.now());
    kit.contexts.clear();
    kit.participants.people.set(SELLER, {
      ...kit.participants.people.get(SELLER)!,
      disabled: true,
    });
    expect(
      await refusal(kit.send.execute(text(BUYER, conversation.id, 'x'))),
    ).toMatchObject({
      code: ErrorCode.USER_BLOCKED,
      details: { blockedBy: 'me' },
    });
    await kit.blocks.remove(BUYER, SELLER);
    expect(
      await refusal(kit.send.execute(text(BUYER, conversation.id, 'x'))),
    ).toMatchObject({
      code: ErrorCode.CONVERSATION_READ_ONLY,
      details: { reason: 'counterpart_deactivated' },
    });
    kit.participants.people.set(SELLER, {
      ...kit.participants.people.get(SELLER)!,
      disabled: false,
    });
    expect(
      await refusal(kit.send.execute(text(BUYER, conversation.id, 'x'))),
    ).toMatchObject({
      details: { reason: 'context_unavailable' },
    });
    expect(kit.limit.counts.size).toBe(0);
    expect(kit.messages.rows).toEqual([]);
  });

  it('refuses a feed-banned sender with FEED_BANNED, storing nothing, but still answers a repeat', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const first = await kit.send.execute(
      text(BUYER, conversation.id, 'أول', CLIENT_ID),
    );
    kit.participants.feedBanned.add(BUYER);

    expect(
      await refusal(kit.send.execute(text(BUYER, conversation.id, 'x'))),
    ).toMatchObject({ code: ErrorCode.FEED_BANNED });
    expect(kit.messages.rows).toHaveLength(1);
    expect(
      (await kit.send.execute(text(BUYER, conversation.id, 'أول', CLIENT_ID)))
        .message,
    ).toEqual(first.message);
  });

  it('refuses the 31st message within the window with RATE_LIMITED', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    for (let i = 0; i < 30; i += 1) {
      await kit.send.execute(text(BUYER, conversation.id, `رسالة ${i}`));
    }
    expect(
      await refusal(kit.send.execute(text(BUYER, conversation.id, 'زيادة'))),
    ).toMatchObject({
      code: ErrorCode.RATE_LIMITED,
      retryAfterSeconds: 60,
    });
    expect(kit.messages.rows).toHaveLength(30);
  });

  it('keeps createdAt monotonic when the clock goes back', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    await kit.send.execute(text(BUYER, conversation.id, 'أول'));
    kit.clock.set(new Date(CHAT_NOW.getTime() - 5000));
    const second = await kit.send.execute(
      text(SELLER, conversation.id, 'ثاني'),
    );
    expect(second.message.createdAt).toEqual(new Date(CHAT_NOW.getTime() + 1));
  });

  it('never gives two messages the same createdAt, so (createdAt, id) order is send order', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const sent = [];
    for (const body of ['أول', 'ثاني', 'ثالث']) {
      sent.push(await kit.send.execute(text(BUYER, conversation.id, body)));
    }
    expect(sent.map((view) => view.message.createdAt.getTime())).toEqual([
      CHAT_NOW.getTime(),
      CHAT_NOW.getTime() + 1,
      CHAT_NOW.getTime() + 2,
    ]);
  });

  it('sends an image of the sender and refuses another’s, an unready one and a reused one on mediaId', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    kit.media.files = [
      { id: 'photo-1', ownerId: BUYER, purpose: 'chat.image', isReady: true },
      { id: 'photo-2', ownerId: SELLER, purpose: 'chat.image', isReady: true },
      { id: 'photo-3', ownerId: BUYER, purpose: 'chat.image', isReady: false },
      {
        id: 'photo-4',
        ownerId: BUYER,
        purpose: 'stories.media',
        isReady: true,
      },
    ];
    const image = (mediaId: string, body: string | null = null) => ({
      ...text(BUYER, conversation.id, ''),
      type: 'image' as const,
      body,
      mediaId,
    });
    const sent = await kit.send.execute(image('photo-1', 'هذي صورة الحزمة'));
    expect(sent.image?.url).toContain('photo-1');
    expect(sent.image?.contentType).toBe('image/webp');
    for (const mediaId of [
      'photo-1',
      'photo-2',
      'photo-3',
      'photo-4',
      'missing',
    ]) {
      expect(await refusal(kit.send.execute(image(mediaId)))).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [{ field: 'mediaId' }],
      });
    }
  });

  it('answers a parallel repeat that won the unique key with its message', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const [a, b] = await Promise.all([
      kit.send.execute(text(BUYER, conversation.id, 'مرة', CLIENT_ID)),
      kit.send.execute(text(BUYER, conversation.id, 'مرة', CLIENT_ID)),
    ]);
    expect(a.message.id).toBe(b.message.id);
    expect(kit.messages.rows).toHaveLength(1);
    expect(kit.pushQueue.messageIds).toHaveLength(1);
  });
});
