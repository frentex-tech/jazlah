import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  SELLER,
  text,
} from './chat-test-kit.fake';

describe('ReadConversationTranscriptUseCase', () => {
  it('reads oldest first, only up to `until`, the next page strictly after the cursor', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    const ids: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      kit.clock.set(new Date(CHAT_NOW.getTime() + i * 1000));
      ids.push(
        (
          await kit.send.execute(
            text(i === 1 ? SELLER : BUYER, conversation.id, `${i}`),
          )
        ).message.id,
      );
    }
    const until = new Date(CHAT_NOW.getTime() + 1000);
    const first = await kit.transcript.execute({
      conversationId: conversation.id,
      until,
      page: { cursor: null, limit: 1 },
    });
    expect(first.items).toEqual([
      {
        id: ids[0],
        senderId: BUYER,
        type: 'text',
        body: '0',
        image: null,
        readAt: null,
        createdAt: CHAT_NOW,
      },
    ]);
    const second = await kit.transcript.execute({
      conversationId: conversation.id,
      until,
      page: { cursor: first.nextCursor, limit: 1 },
    });
    expect(second.items.map((m) => m.id)).toEqual([ids[1]]);
    expect(second.nextCursor).toBeNull();
  });
});
