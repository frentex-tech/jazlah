import { ErrorCode } from '@common/errors/error-code.enum';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  refusal,
  SELLER,
  text,
} from './chat-test-kit.fake';

describe('ReadConversationUseCase', () => {
  it('marks the other side’s messages up to one read, tells both rooms once, and is idempotent', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const first = await kit.send.execute(text(BUYER, conversation.id, 'أول'));
    kit.clock.set(new Date(CHAT_NOW.getTime() + 1000));
    await kit.send.execute(text(BUYER, conversation.id, 'ثاني'));
    kit.emits.length = 0;

    const view = await kit.read.execute(
      SELLER,
      conversation.id,
      first.message.id,
    );

    expect(view.summary.unreadCount).toBe(1);
    expect(kit.emits).toEqual(
      [BUYER, SELLER].map((id) => ({
        room: `user:${id}`,
        event: REALTIME_EVENTS.chatRead,
        payload: {
          conversationId: conversation.id,
          readerId: SELLER,
          upToMessageId: first.message.id,
          readAt: '2026-12-27T09:14:06.120Z',
        },
      })),
    );
    expect(
      (await kit.get.execute(BUYER, conversation.id)).summary
        .counterpartReadUpToMessageId,
    ).toBe(first.message.id);

    await kit.read.execute(SELLER, conversation.id, first.message.id);
    await kit.read.execute(BUYER, conversation.id, first.message.id);
    expect(kit.emits).toHaveLength(2);
  });

  it('refuses a message outside the conversation on upToMessageId', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    expect(
      await refusal(kit.read.execute(SELLER, conversation.id, 'message-9')),
    ).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'upToMessageId' }],
    });
  });
});
