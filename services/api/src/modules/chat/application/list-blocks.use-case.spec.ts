import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  SELLER,
  STRANGER,
} from './chat-test-kit.fake';

describe('ListBlocksUseCase', () => {
  it('lists the users I blocked, newest first, paged', async () => {
    const kit = chatTestKit();
    await kit.block.execute(BUYER, SELLER);
    kit.clock.set(new Date(CHAT_NOW.getTime() + 1000));
    await kit.block.execute(BUYER, STRANGER);
    await kit.block.execute(SELLER, BUYER);

    const first = await kit.listBlocks.execute(BUYER, {
      cursor: null,
      limit: 1,
    });
    expect(first.items).toEqual([
      {
        userId: STRANGER,
        name: 'سارة',
        blocked: true,
        blockedAt: new Date(CHAT_NOW.getTime() + 1000),
      },
    ]);
    const second = await kit.listBlocks.execute(BUYER, {
      cursor: first.nextCursor,
      limit: 1,
    });
    expect(second.items.map((b) => b.userId)).toEqual([SELLER]);
    expect(second.nextCursor).toBeNull();
  });
});
