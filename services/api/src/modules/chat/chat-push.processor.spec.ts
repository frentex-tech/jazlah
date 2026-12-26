import type { Job } from 'bullmq';
import {
  BUYER,
  chatTestKit,
  openListing,
  SELLER,
  text,
} from './application/chat-test-kit.fake';
import { ChatPushProcessor } from './chat-push.processor';

it('pushes the job’s message through the use case, skips it once the recipient is connected, and refuses a malformed payload', async () => {
  const kit = chatTestKit();
  const conversation = await openListing(kit);
  kit.pushSender.tokens.set(SELLER, ['token-1']);
  const sent = await kit.send.execute(
    text(BUYER, conversation.id, 'السلام عليكم'),
  );
  const processor = new ChatPushProcessor(kit.push);
  const job = {
    name: 'send-chat-push',
    data: { messageId: sent.message.id },
  } as Job;

  await processor.process(job);
  kit.presence.online.add(`user:${SELLER}`);
  await processor.process(job);

  expect(kit.pushSender.sent).toHaveLength(1);
  await expect(
    processor.process({
      name: 'send-chat-push',
      data: { messageId: 'x' },
    } as Job),
  ).rejects.toThrow();
});
