import { ErrorCode } from '@common/errors/error-code.enum';
import {
  BUYER,
  CHAT_NOW,
  chatTestKit,
  openListing,
  refusal,
  SELLER,
  STRANGER,
  text,
} from './chat-test-kit.fake';

describe('GetChatMessageUseCase', () => {
  it('re-signs an image on each read, and hides it outside the caller’s conversation', async () => {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    kit.media.files = [
      { id: 'photo-1', ownerId: BUYER, purpose: 'chat.image', isReady: true },
    ];
    const sent = await kit.send.execute({
      ...text(BUYER, conversation.id, ''),
      type: 'image',
      body: null,
      mediaId: 'photo-1',
    });
    kit.clock.set(new Date(CHAT_NOW.getTime() + 600_000));

    const again = await kit.getMessage.execute(
      SELLER,
      conversation.id,
      sent.message.id,
    );
    expect(again.image?.expiresAt).toEqual(
      new Date(CHAT_NOW.getTime() + 900_000),
    );
    expect(
      await refusal(
        kit.getMessage.execute(STRANGER, conversation.id, sent.message.id),
      ),
    ).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    expect(
      await refusal(
        kit.getMessage.execute(BUYER, conversation.id, 'message-9'),
      ),
    ).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
