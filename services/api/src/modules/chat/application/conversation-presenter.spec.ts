import { BUYER, chatTestKit, openListing, SELLER } from './chat-test-kit.fake';

describe('ConversationPresenter', () => {
  it('names the first read-only reason in the order of chat.md §2.1', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const reason = async () =>
      (await kit.get.execute(BUYER, conversation.id)).readOnlyReason;

    kit.contexts.clear();
    expect(await reason()).toBe('context_unavailable');
    kit.participants.people.delete(SELLER);
    expect(await reason()).toBe('counterpart_deactivated');
    await kit.blocks.create(SELLER, BUYER, kit.clock.now());
    expect(await reason()).toBe('blocked_me');
    kit.participants.feedBanned.add(BUYER);
    expect(await reason()).toBe('feed_banned');
    await kit.blocks.create(BUYER, SELLER, kit.clock.now());
    expect(await reason()).toBe('blocked_by_me');
    expect((await kit.get.execute(BUYER, conversation.id)).block).toEqual({
      blockedByMe: true,
      blockedMe: true,
    });
  });

  it('answers feed_banned to the banned caller only; the other side can still send', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    kit.participants.feedBanned.add(SELLER);

    expect(
      (await kit.get.execute(SELLER, conversation.id)).readOnlyReason,
    ).toBe('feed_banned');
    expect(
      (await kit.get.execute(BUYER, conversation.id)).readOnlyReason,
    ).toBeNull();
  });

  it('shows the removed card without a resolver', async () => {
    const kit = chatTestKit({ withResolver: false });
    kit.conversations.rows.push({
      id: 'conversation-9',
      contextType: 'feed_listing',
      contextId: 'listing-9',
      buyerId: BUYER,
      sellerId: SELLER,
      lastMessageAt: null,
      createdAt: kit.clock.now(),
    });
    expect((await kit.get.execute(BUYER, 'conversation-9')).context).toEqual({
      type: 'feed_listing',
      id: 'listing-9',
      title: null,
      typeName: null,
      quantity: null,
      imageUrl: null,
      status: 'removed',
      available: false,
      priceHalalasPerUnit: null,
      unit: null,
      unitWeightKg: null,
    });
  });
});
