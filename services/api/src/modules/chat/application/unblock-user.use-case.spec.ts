import { ErrorCode } from '@common/errors/error-code.enum';
import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  refusal,
  SELLER,
  text,
} from './chat-test-kit.fake';

describe('UnblockUserUseCase', () => {
  it('removes only my block: the pair stays blocked while the other one blocked me, and sending comes back after both', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    await kit.block.execute(BUYER, SELLER);
    await kit.block.execute(SELLER, BUYER);
    kit.emits.length = 0;

    expect(await kit.unblock.execute(BUYER, SELLER)).toEqual({
      userId: SELLER,
      name: null,
      blocked: false,
      blockedAt: null,
    });
    expect(kit.emits).toHaveLength(2);
    expect((await kit.get.execute(BUYER, conversation.id)).readOnlyReason).toBe(
      'blocked_me',
    );

    await kit.unblock.execute(BUYER, SELLER);
    expect(kit.emits).toHaveLength(2);
    await kit.unblock.execute(SELLER, BUYER);
    await expect(
      kit.send.execute(text(BUYER, conversation.id, 'رجعنا')),
    ).resolves.toBeDefined();
  });

  it('refuses oneself and an unknown user', async () => {
    const kit = chatTestKit();
    expect(await refusal(kit.unblock.execute(BUYER, BUYER))).toMatchObject({
      code: ErrorCode.CONVERSATION_SELF,
    });
    expect(await refusal(kit.unblock.execute(BUYER, 'nobody'))).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });

  it('answers a staff account like an unknown id, but still removes a block already held on one', async () => {
    const kit = chatTestKit();
    kit.participants.staff.add(SELLER);
    expect(await refusal(kit.unblock.execute(BUYER, SELLER))).toEqual(
      await refusal(kit.unblock.execute(BUYER, 'nobody')),
    );

    await kit.blocks.create(BUYER, SELLER, CHAT_NOW);
    expect(await kit.unblock.execute(BUYER, SELLER)).toMatchObject({
      userId: SELLER,
      blocked: false,
    });
    expect(await kit.blocks.find(BUYER, SELLER)).toBeNull();
  });
});
