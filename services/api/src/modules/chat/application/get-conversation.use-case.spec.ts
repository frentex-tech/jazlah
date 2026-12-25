import { ErrorCode } from '@common/errors/error-code.enum';
import {
  BUYER,
  chatTestKit,
  openListing,
  refusal,
  SELLER,
  STRANGER,
  text,
} from './chat-test-kit.fake';

describe('GetConversationUseCase', () => {
  it('shows each side its own view, and NOT_FOUND to anyone else', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    await kit.send.execute(text(BUYER, conversation.id, 'السلام عليكم'));

    const seller = await kit.get.execute(SELLER, conversation.id);
    expect(seller).toMatchObject({
      myRole: 'seller',
      counterpart: { userId: BUYER, name: 'محمد العتيبي' },
      summary: { unreadCount: 1, counterpartReadUpToMessageId: null },
    });
    expect(
      (await kit.get.execute(BUYER, conversation.id)).summary.unreadCount,
    ).toBe(0);
    expect(
      await refusal(kit.get.execute(STRANGER, conversation.id)),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
