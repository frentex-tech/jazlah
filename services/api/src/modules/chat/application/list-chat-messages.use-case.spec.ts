import { ErrorCode } from '@common/errors/error-code.enum';
import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  refusal,
  SELLER,
  STRANGER,
  text,
} from './chat-test-kit.fake';

describe('ListChatMessagesUseCase', () => {
  it('back-scrolls newest first and resyncs oldest first after a message', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const sent = [];
    for (let i = 0; i < 4; i += 1) {
      kit.clock.set(new Date(CHAT_NOW.getTime() + i * 1000));
      sent.push(
        (
          await kit.send.execute(
            text(i % 2 === 0 ? BUYER : SELLER, conversation.id, `${i}`),
          )
        ).message.id,
      );
    }
    const back = await kit.listMessages.execute(SELLER, conversation.id, {
      mode: 'back',
      page: { cursor: null, limit: 3 },
    });
    expect(back.items.map((v) => v.message.id)).toEqual([
      sent[3],
      sent[2],
      sent[1],
    ]);
    expect(back.nextCursor).not.toBeNull();

    const after = await kit.listMessages.execute(BUYER, conversation.id, {
      mode: 'after',
      after: sent[0],
      limit: 2,
    });
    expect(after.items.map((v) => v.message.id)).toEqual([sent[1], sent[2]]);
    expect(after.nextCursor).toBeNull();
  });

  it('refuses an `after` outside the conversation (VALIDATION_FAILED) and a non-participant (NOT_FOUND)', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    expect(
      await refusal(
        kit.listMessages.execute(BUYER, conversation.id, {
          mode: 'after',
          after: 'message-9',
          limit: 20,
        }),
      ),
    ).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'after' }],
    });
    expect(
      await refusal(
        kit.listMessages.execute(STRANGER, conversation.id, {
          mode: 'back',
          page: { cursor: null, limit: 20 },
        }),
      ),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
