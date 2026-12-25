import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  SELLER,
  text,
} from '../application/chat-test-kit.fake';
import { toConversationResponse } from './to-conversation-response';

describe('toConversationResponse', () => {
  it('writes chat.md §3.1 for the viewer: lastMessageAt falls back to createdAt, canSend follows readOnlyReason', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    expect(
      toConversationResponse(await kit.get.execute(BUYER, conversation.id)),
    ).toMatchObject({
      id: conversation.id,
      lastMessage: null,
      lastMessageAt: CHAT_NOW.toISOString(),
      canSend: true,
      readOnlyReason: null,
    });
    const sent = await kit.send.execute(
      text(BUYER, conversation.id, 'السلام عليكم'),
    );
    await kit.block.execute(SELLER, BUYER);
    const { context, ...rest } = toConversationResponse(
      await kit.get.execute(SELLER, conversation.id),
    );
    expect(context).toMatchObject({ type: 'feed_listing', status: 'active' });
    expect(rest).toEqual({
      id: conversation.id,
      myRole: 'seller',
      counterpart: { userId: BUYER, name: 'محمد العتيبي' },
      lastMessage: {
        id: sent.message.id,
        type: 'text',
        body: 'السلام عليكم',
        sentByMe: false,
        createdAt: CHAT_NOW.toISOString(),
      },
      unreadCount: 1,
      counterpartReadUpToMessageId: null,
      blockedByMe: true,
      blockedMe: false,
      canSend: false,
      readOnlyReason: 'blocked_by_me',
      lastMessageAt: CHAT_NOW.toISOString(),
      createdAt: CHAT_NOW.toISOString(),
    });
  });
});
