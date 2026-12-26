import {
  BUYER,
  chatTestKit,
  openListing,
  SELLER,
  text,
} from './chat-test-kit.fake';

describe('GetChatUnreadUseCase', () => {
  it('counts the conversations with unread messages and the messages, which a read clears', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    await kit.send.execute(text(BUYER, conversation.id, 'أول'));
    const last = await kit.send.execute(text(BUYER, conversation.id, 'ثاني'));
    expect(await kit.unread.execute(SELLER)).toEqual({
      conversations: 1,
      messages: 2,
    });
    await kit.read.execute(SELLER, conversation.id, last.message.id);
    expect(await kit.unread.execute(SELLER)).toEqual({
      conversations: 0,
      messages: 0,
    });
  });
});
