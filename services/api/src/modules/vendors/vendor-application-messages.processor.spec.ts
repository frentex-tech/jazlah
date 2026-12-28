import type { Job } from 'bullmq';
import type { MailMessage } from '@integrations/mail';
import { RelayVendorApplicationMessagesUseCase } from './application/relay-vendor-application-messages.use-case';
import { SendVendorApplicationMessageUseCase } from './application/send-vendor-application-message.use-case';
import { buildVendorsUseCases } from './application/vendors-use-cases.fake';
import { submitted } from './application/vendors-test-data.fake';
import { VendorApplicationMessagesProcessor } from './vendor-application-messages.processor';

const OUTBOX_ID = '00000000-0000-4000-8000-0000000000e1';

async function setUp() {
  const kit = buildVendorsUseCases();
  await submitted(kit);
  const entry = { id: OUTBOX_ID, payload: kit.outbox.rows[0]?.payload };
  let completed = false;
  const outbox = {
    pending: () => Promise.resolve(completed ? [] : [entry]) as never,
    complete: () => {
      completed = true;
      return Promise.resolve();
    },
    find: () => Promise.resolve(entry) as never,
  };
  const add = jest.fn().mockResolvedValue({});
  const mails: MailMessage[] = [];
  const processor = new VendorApplicationMessagesProcessor(
    new RelayVendorApplicationMessagesUseCase(outbox, kit.applications, {
      add,
    }),
    new SendVendorApplicationMessageUseCase(
      outbox,
      kit.applications,
      kit.accounts,
      {
        send: (message: MailMessage) => {
          mails.push(message);
          return Promise.resolve({ provider: 'fake', messageId: 'm' });
        },
      },
      { send: () => Promise.reject(new Error('no sms expected')) },
      { dashboardPublicBaseUrl: 'https://dashboard.example' },
    ),
  );
  return { processor, add, mails };
}

describe('VendorApplicationMessagesProcessor', () => {
  it('runs the relay on the scheduled job, and a second run adds nothing again', async () => {
    const { processor, add } = await setUp();

    await processor.process({ name: 'relay' } as Job);
    await processor.process({ name: 'relay' } as Job);

    expect(add).toHaveBeenCalledTimes(1);
    expect(add).toHaveBeenCalledWith(
      'mail',
      { outboxId: OUTBOX_ID },
      expect.objectContaining({
        jobId: `vendor-application-message.${OUTBOX_ID}.mail`,
        attempts: 5,
      }),
    );
  });

  it('sends a mail job with its job id as the idempotency key, the same key on a rerun', async () => {
    const { processor, mails } = await setUp();
    const job = { name: 'mail', data: { outboxId: OUTBOX_ID } } as Job;

    await processor.process(job);
    await processor.process(job);

    expect(mails.map((mail) => mail.idempotencyKey)).toEqual([
      `vendor-application-message.${OUTBOX_ID}.mail`,
      `vendor-application-message.${OUTBOX_ID}.mail`,
    ]);
  });

  it('refuses a job of another name or without an outbox id', async () => {
    const { processor } = await setUp();

    await expect(
      processor.process({ name: 'push', data: { outboxId: OUTBOX_ID } } as Job),
    ).rejects.toThrow();
    await expect(
      processor.process({ name: 'mail', data: {} } as Job),
    ).rejects.toThrow();
  });
});
