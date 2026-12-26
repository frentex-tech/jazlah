import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  REQUEST,
  SELLER,
  STRANGER,
  text,
} from './chat-test-kit.fake';

describe('ListConversationsUseCase', () => {
  it('lists only conversations with a message, newest message first, paged', async () => {
    const kit = chatTestKit();
    const listing = await openListing(kit);
    const request = (
      await kit.open.execute({
        contextType: 'feed_buy_request',
        contextId: REQUEST,
        initiatorId: STRANGER,
      })
    ).conversation;
    expect(
      (await kit.list.execute(BUYER, { cursor: null, limit: 20 })).items,
    ).toEqual([]);

    await kit.send.execute(text(BUYER, listing.id, 'أول'));
    kit.clock.set(new Date(CHAT_NOW.getTime() + 1000));
    await kit.send.execute(text(STRANGER, request.id, 'عندي'));

    const first = await kit.list.execute(BUYER, { cursor: null, limit: 1 });
    expect(first.items.map((v) => v.conversation.id)).toEqual([request.id]);
    expect(first.items[0].summary.unreadCount).toBe(1);
    const second = await kit.list.execute(BUYER, {
      cursor: first.nextCursor,
      limit: 1,
    });
    expect(second.items.map((v) => v.conversation.id)).toEqual([listing.id]);
    expect(second.nextCursor).toBeNull();
    expect(
      (await kit.list.execute(SELLER, { cursor: null, limit: 20 })).items,
    ).toHaveLength(1);
  });
});
