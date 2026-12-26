import { BUYER, chatTestKit, openListing, SELLER } from './chat-test-kit.fake';

describe('FindModeratedConversationUseCase', () => {
  it('finds a conversation with its participants, buyer first, and null for none', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    expect(await kit.findModerated.execute(conversation.id)).toEqual({
      id: conversation.id,
      participants: [
        { id: BUYER, name: 'محمد العتيبي' },
        { id: SELLER, name: null },
      ],
      context: { type: 'feed_listing', id: conversation.contextId },
    });
    expect(await kit.findModerated.execute('nope')).toBeNull();
  });
});
