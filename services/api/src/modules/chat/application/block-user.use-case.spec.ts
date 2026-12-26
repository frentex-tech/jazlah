import { ErrorCode } from '@common/errors/error-code.enum';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  refusal,
  SELLER,
} from './chat-test-kit.fake';

describe('BlockUserUseCase', () => {
  it('blocks once, keeps the first blockedAt, and tells both sides about each conversation of the pair', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);

    expect(await kit.block.execute(SELLER, BUYER)).toEqual({
      userId: BUYER,
      name: 'محمد العتيبي',
      blocked: true,
      blockedAt: CHAT_NOW,
    });
    kit.clock.set(new Date(CHAT_NOW.getTime() + 1000));
    expect((await kit.block.execute(SELLER, BUYER)).blockedAt).toEqual(
      CHAT_NOW,
    );
    expect(kit.emits).toEqual(
      [BUYER, SELLER].map((id) => ({
        room: `user:${id}`,
        event: REALTIME_EVENTS.chatConversation,
        payload: { conversationId: conversation.id },
      })),
    );
  });

  it('refuses oneself (CONVERSATION_SELF) and an unknown user (NOT_FOUND)', async () => {
    const kit = chatTestKit();
    expect(await refusal(kit.block.execute(BUYER, BUYER))).toMatchObject({
      code: ErrorCode.CONVERSATION_SELF,
    });
    expect(await refusal(kit.block.execute(BUYER, 'nobody'))).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });

  it('answers a staff account exactly like an unknown id (NOT_FOUND), creating no block', async () => {
    const kit = chatTestKit();
    kit.participants.staff.add(SELLER);

    expect(await refusal(kit.block.execute(BUYER, SELLER))).toEqual(
      await refusal(kit.block.execute(BUYER, 'nobody')),
    );
    expect(await kit.blocks.find(BUYER, SELLER)).toBeNull();
  });
});
