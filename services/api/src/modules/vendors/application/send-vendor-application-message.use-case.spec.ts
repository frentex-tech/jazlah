import { UnrecoverableError } from 'bullmq';
import {
  MailError,
  MailNotSentError,
  type MailMessage,
} from '@integrations/mail';
import { SmsError, type SendSmsRequest } from '@integrations/sms';
import { SendVendorApplicationMessageUseCase } from './send-vendor-application-message.use-case';
import {
  buildVendorsUseCases,
  type VendorsKit,
} from './vendors-use-cases.fake';
import {
  ADMIN,
  APPLICANT,
  applicationInput,
  submitted,
} from './vendors-test-data.fake';

const PHONE = '+966500000001';

/** The use case over the kit, reading outbox row `row-<n>` as the kit's n-th entry. */
function senderOf(kit: VendorsKit) {
  const mails: MailMessage[] = [];
  const texts: SendSmsRequest[] = [];
  const failures: { mail: Error[]; sms: Error[] } = { mail: [], sms: [] };
  kit.accounts.phones.set(APPLICANT, PHONE);
  const sender = new SendVendorApplicationMessageUseCase(
    {
      find: (id: string) =>
        Promise.resolve(
          kit.outbox.rows[Number(id.replace('row-', '')) - 1] ?? null,
        ) as never,
    },
    kit.applications,
    kit.accounts,
    {
      send: (message: MailMessage) => {
        const failure = failures.mail.shift();
        if (failure !== undefined) return Promise.reject(failure);
        mails.push(message);
        return Promise.resolve({ provider: 'fake', messageId: 'm' });
      },
    },
    {
      send: (request: SendSmsRequest) => {
        const failure = failures.sms.shift();
        if (failure !== undefined) return Promise.reject(failure);
        texts.push(request);
        return Promise.resolve({ provider: 'fake', messageId: 's' });
      },
    },
    { dashboardPublicBaseUrl: 'https://dashboard.example' },
  );
  return { sender, mails, texts, failures };
}

async function approved(kit: VendorsKit, input = applicationInput(kit)) {
  const application = await kit.submitApplication.execute(input);
  await kit.approveApplication.execute({
    applicationId: application.id,
    reviewerId: ADMIN,
    commissionBasisPoints: 1275,
  });
  return application;
}

describe('SendVendorApplicationMessageUseCase', () => {
  it('emails the received message with its number, keyed by its job id', async () => {
    const kit = buildVendorsUseCases();
    const application = await submitted(kit);
    const { sender, mails } = senderOf(kit);

    await sender.execute('row-1', 'mail');

    const number = `V-${application.number}`;
    expect(mails).toEqual([
      expect.objectContaining({
        to: 'owner@alnokhba.sa',
        subject: `استلمنا طلب انضمامك إلى جزلة (${number}) · We received your Jazlah application (${number})`,
        idempotencyKey: 'vendor-application-message.row-1.mail',
      }),
    ]);
    expect(mails[0]?.text).toContain('أهلًا ملحمة النخبة،');
    expect(mails[0]?.html).toContain('<div dir="rtl" lang="ar">');
  });

  it('emails the approval with the approved commission and texts the number, no link', async () => {
    const kit = buildVendorsUseCases();
    const application = await approved(kit);
    const { sender, mails, texts } = senderOf(kit);

    await sender.execute('row-2', 'mail');
    await sender.execute('row-2', 'sms');

    expect(mails[0]?.text).toContain('نسبة العمولة: 12.75% من كل طلب.');
    expect(mails[0]?.text).toContain('https://dashboard.example/en/login');
    expect(texts).toEqual([
      {
        to: PHONE,
        text: `جزلة: تم قبول طلبك V-${application.number}. التفاصيل في بريدك.`,
      },
    ]);
  });

  it('emails the rejection with the reason as written', async () => {
    const kit = buildVendorsUseCases();
    const application = await submitted(kit);
    await kit.rejectApplication.execute({
      applicationId: application.id,
      reviewerId: ADMIN,
      reason: 'صورة السجل غير واضحة',
    });
    const { sender, mails } = senderOf(kit);

    await sender.execute('row-2', 'mail');

    expect(mails[0]?.text).toContain('السبب: صورة السجل غير واضحة');
    expect(mails[0]?.text).toContain('Reason: صورة السجل غير واضحة');
  });

  it('sends no email without a contact email, and the SMS points to the dashboard', async () => {
    const kit = buildVendorsUseCases();
    const input = applicationInput(kit);
    const application = await approved(kit, {
      ...input,
      details: { ...input.details, contactEmail: null },
    });
    const { sender, mails, texts } = senderOf(kit);

    await sender.execute('row-2', 'mail');
    await sender.execute('row-2', 'sms');

    expect(mails).toEqual([]);
    expect(texts[0]?.text).toBe(
      `جزلة: تم قبول طلبك V-${application.number}. ادخل إلى لوحة التاجر برقم جوالك.`,
    );
  });

  it('sends nothing for an erased application, a deleted account or a malformed entry', async () => {
    const kit = buildVendorsUseCases();
    await approved(kit);
    const { sender, mails, texts } = senderOf(kit);
    kit.accounts.delete(APPLICANT);
    kit.outbox.rows = [
      ...kit.outbox.rows,
      { sourceKey: 'x', topic: 'vendors.application-messages', payload: {} },
      {
        sourceKey: 'y',
        topic: 'vendors.application-messages',
        payload: {
          applicationId: '00000000-0000-4000-8000-0000000000ff',
          kind: 'received',
        },
      },
    ];

    await sender.execute('row-2', 'sms');
    await sender.execute('row-3', 'mail');
    await sender.execute('row-4', 'mail');
    await sender.execute('row-9', 'mail');

    expect(mails).toEqual([]);
    expect(texts).toEqual([]);
  });

  it('rethrows a retryable failure for the queue to retry, then sends on the retry', async () => {
    const kit = buildVendorsUseCases();
    await submitted(kit);
    const { sender, mails, failures } = senderOf(kit);
    const timeout = new MailNotSentError([
      { provider: 'fake', error: new MailError('timeout') },
    ]);
    failures.mail.push(timeout);

    await expect(sender.execute('row-1', 'mail')).rejects.toBe(timeout);
    await sender.execute('row-1', 'mail');

    expect(mails).toHaveLength(1);
  });

  it.each([
    ['mail', new MailError('invalid-message')],
    ['mail', new MailError('quota-exceeded')],
    ['sms', new SmsError('invalid-number')],
  ] as const)(
    'ends the job at once on a non-retryable %s failure',
    async (channel, error) => {
      const kit = buildVendorsUseCases();
      await approved(kit);
      const { sender, failures } = senderOf(kit);
      failures[channel].push(error);

      await expect(sender.execute('row-2', channel)).rejects.toBeInstanceOf(
        UnrecoverableError,
      );
    },
  );

  it('rethrows an unexpected error as it is, for a retry', async () => {
    const kit = buildVendorsUseCases();
    await approved(kit);
    const { sender, failures } = senderOf(kit);
    const error = new Error('connection reset');
    failures.sms.push(error);

    await expect(sender.execute('row-2', 'sms')).rejects.toBe(error);
  });
});
