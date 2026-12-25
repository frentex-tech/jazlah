import {
  BUYER,
  chatTestKit,
  openListing,
  SELLER,
  text,
} from './chat-test-kit.fake';

const SIGNAL = new AbortController().signal;

describe('SendChatPushUseCase', () => {
  async function sent() {
    const kit = chatTestKit();
    const conversation = await openListing(kit);
    kit.pushSender.tokens.set(SELLER, ['token-1']);
    kit.pushSender.tokens.set(BUYER, ['token-2']);
    const view = await kit.send.execute(
      text(BUYER, conversation.id, 'س'.repeat(150)),
    );
    return { kit, conversation, message: view.message };
  }

  it('pushes an offline recipient in their language, the body cut to 100 characters', async () => {
    const { kit, conversation, message } = await sent();
    await kit.push.execute(message.id, SIGNAL);
    expect(kit.pushSender.sent).toEqual([
      {
        messageId: message.id,
        conversationId: conversation.id,
        destinations: ['token-1'],
        title: 'محمد العتيبي',
        body: 'س'.repeat(100),
      },
    ]);
  });

  it('names an unnamed sender in the recipient’s language and shows a photo', async () => {
    const { kit, conversation } = await sent();
    kit.media.files = [
      { id: 'photo-1', ownerId: SELLER, purpose: 'chat.image', isReady: true },
    ];
    const photo = await kit.send.execute({
      ...text(SELLER, conversation.id, ''),
      type: 'image',
      body: null,
      mediaId: 'photo-1',
    });
    await kit.push.execute(photo.message.id, SIGNAL);
    expect(kit.pushSender.sent[0]).toMatchObject({
      title: 'مستخدم جزلة',
      body: '📷 صورة',
      destinations: ['token-2'],
    });
  });

  it('sends nothing while chat is off, the pair is blocked, or the recipient is connected', async () => {
    const { kit, message } = await sent();
    kit.features.chat = false;
    await kit.push.execute(message.id, SIGNAL);
    kit.features.chat = true;
    kit.presence.online.add(`user:${SELLER}`);
    await kit.push.execute(message.id, SIGNAL);
    kit.presence.online.clear();
    await kit.blocks.create(SELLER, BUYER, kit.clock.now());
    await kit.push.execute(message.id, SIGNAL);
    expect(kit.pushSender.sent).toEqual([]);
  });
});
