import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { App } from 'supertest/types';
import { DbContext } from '@infra/database/db-context';
import { OutboxStore } from '@infra/database/outbox-store';
import { PrismaService } from '@infra/database/prisma.service';
import { buildJobId } from '@infra/queue/build-job-id';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { MAIL_PORTS, MailError } from '@integrations/mail';
import { FakeMailProvider } from '@integrations/mail/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import {
  RelayVendorApplicationMessagesUseCase,
  VENDOR_APPLICATION_MESSAGES,
  VendorApplicationMessagesProcessor,
} from '@modules/vendors';
import { createHttpApp } from './support/create-http-app';
import { waitForWorkerEvent } from './support/wait-for-worker-event';
import { VendorJourney, type TestUser } from './support/vendor-journey';

const APPROVED_SMS = 'جزلة: تم قبول طلبك';

/**
 * The vendor application emails and approval SMS end to end (#252, vendor-emails.md
 * §13): submit, approve and reject write an outbox entry; the relay (run here by hand,
 * its scheduler is off in e2e) adds the send jobs, which this suite's worker sends
 * through the fake mail and SMS providers. Only this suite's entries are relayed (other
 * suites share the database). Writes no settings: parallel phase.
 */
describe('Vendor application messages (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  const mail = new FakeMailProvider();
  const sms = new FakeSmsProvider();
  const applicationIds = new Set<string>();

  beforeAll(async () => {
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      workers: [VendorApplicationMessagesProcessor],
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: MAIL_PORTS, useValue: [mail] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    jest.spyOn(app.get(OutboxStore), 'pending').mockImplementation((topic) =>
      app.get(DbContext).client.outboxEvent.findMany({
        where: {
          topic,
          processedAt: null,
          OR: [...applicationIds].map((applicationId) => ({
            payload: { path: ['applicationId'], equals: applicationId },
          })),
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
    );
    journey = new VendorJourney(app, sms, storage);
    admin = await journey.admin();
  });

  afterAll(async () => {
    if (app === undefined) return;
    await app.get(VendorApplicationMessagesProcessor).worker.pause();
    await queue().obliterate({ force: true });
    await journey.cleanUp();
    await app.close();
  });

  const queue = () =>
    app.get<Queue>(getQueueToken(QUEUE_NAMES.vendorApplicationMessages));
  const as = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];

  async function apply(
    overrides: Record<string, unknown>,
  ): Promise<{ customer: TestUser; applicationId: string; number: string }> {
    const applied = await journey.pendingApplication('applicant', overrides);
    applicationIds.add(applied.applicationId);
    const row = await prisma.vendorApplication.findUnique({
      where: { id: applied.applicationId },
      select: { number: true },
    });
    return { ...applied, number: `V-${row?.number}` };
  }

  /**
   * Relays the application's `kind` entry and waits until each of its jobs on
   * `channels` has finished (`completed`, or `failed` when `failing`).
   */
  async function relay(
    applicationId: string,
    kind: 'received' | 'approved' | 'rejected',
    channels: readonly ('mail' | 'sms')[],
    event: 'completed' | 'failed' = 'completed',
  ) {
    const entry = await prisma.outboxEvent.findUnique({
      where: { sourceKey: `vendor-application:${applicationId}:${kind}` },
    });
    expect(entry).not.toBeNull();
    const worker = app.get(VendorApplicationMessagesProcessor).worker;
    const done = channels.map((channel) =>
      waitForWorkerEvent(
        worker,
        event,
        (job) =>
          job.id ===
          buildJobId(
            VENDOR_APPLICATION_MESSAGES.jobIdOperation,
            entry?.id ?? '',
            channel,
          ),
      ),
    );
    await app.get(RelayVendorApplicationMessagesUseCase).execute();
    return Promise.all(done);
  }

  const mailsTo = (address: string) =>
    mail.sent.filter((message) => message.to === address);
  const approvalTextsTo = (phone: string) =>
    sms.sent.filter(
      (message) =>
        message.to === phone && message.text.startsWith(APPROVED_SMS),
    );
  const approve = (applicationId: string) =>
    journey.http
      .post(`/v1/admin/vendor-applications/${applicationId}/approve`)
      .set(...as(admin))
      .send({ commissionBasisPoints: 1250 });

  it('emails the received message with the number, then the approval with an SMS; a second approval is CONFLICT and sends nothing again', async () => {
    const address = `received-${Date.now()}@example.com`;
    const { customer, applicationId, number } = await apply({
      contactEmail: address,
    });

    await relay(applicationId, 'received', ['mail']);
    expect(mailsTo(address)).toEqual([
      expect.objectContaining({
        subject: `استلمنا طلب انضمامك إلى جزلة (${number}) · We received your Jazlah application (${number})`,
      }),
    ]);

    await approve(applicationId).expect(200);
    await relay(applicationId, 'approved', ['mail', 'sms']);
    const approvedMails = mailsTo(address).slice(1);
    expect(approvedMails).toHaveLength(1);
    expect(approvedMails[0]?.subject).toBe(
      'تم قبول طلب انضمامك إلى جزلة · Your Jazlah application is approved',
    );
    expect(approvedMails[0]?.text).toContain(number);
    expect(approvedMails[0]?.text).toContain('نسبة العمولة: 12.5% من كل طلب.');
    expect(approvalTextsTo(customer.phone)).toEqual([
      {
        to: customer.phone,
        text: `جزلة: تم قبول طلبك ${number}. التفاصيل في بريدك.`,
      },
    ]);

    const again = await approve(applicationId).expect(409);
    expect(again.body).toMatchObject({
      code: 'VENDOR_APPLICATION_NOT_PENDING',
    });
    // The refused approval wrote no second entry, so there is nothing to relay again.
    expect(
      await prisma.outboxEvent.count({
        where: {
          sourceKey: { startsWith: `vendor-application:${applicationId}:` },
        },
      }),
    ).toBe(2);
    expect(mailsTo(address)).toHaveLength(2);
    expect(approvalTextsTo(customer.phone)).toHaveLength(1);
  });

  it('emails the rejection with the admin note', async () => {
    const address = `rejected-${Date.now()}@example.com`;
    const { applicationId, number } = await apply({ contactEmail: address });
    await relay(applicationId, 'received', ['mail']);

    await journey.http
      .post(`/v1/admin/vendor-applications/${applicationId}/reject`)
      .set(...as(admin))
      .send({ reason: 'صورة السجل التجاري غير واضحة' })
      .expect(200);
    await relay(applicationId, 'rejected', ['mail']);

    const rejected = mailsTo(address).slice(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]?.subject).toBe(
      `بخصوص طلب انضمامك إلى جزلة (${number}) · About your Jazlah application (${number})`,
    );
    expect(rejected[0]?.text).toContain('السبب: صورة السجل التجاري غير واضحة');
  });

  it('sends no email without a contact email, and still the approval SMS', async () => {
    const before = mail.sent.length;
    const { customer, applicationId, number } = await apply({});

    await app.get(RelayVendorApplicationMessagesUseCase).execute();
    await approve(applicationId).expect(200);
    await relay(applicationId, 'approved', ['sms']);

    expect(mail.sent).toHaveLength(before);
    expect(approvalTextsTo(customer.phone)).toEqual([
      {
        to: customer.phone,
        text: `جزلة: تم قبول طلبك ${number}. ادخل إلى لوحة التاجر برقم جوالك.`,
      },
    ]);
  });

  it('retries a retryable mail failure until it is sent, the application staying approved', async () => {
    const address = `retry-${Date.now()}@example.com`;
    const { applicationId } = await apply({ contactEmail: address });
    await relay(applicationId, 'received', ['mail']);
    await approve(applicationId).expect(200);

    mail.failNext(new MailError('timeout'));
    const [job] = await relay(applicationId, 'approved', ['mail']);

    expect(job?.attemptsMade).toBe(2);
    expect(mailsTo(address)).toHaveLength(2);
    expect(
      (
        await prisma.vendorApplication.findUnique({
          where: { id: applicationId },
        })
      )?.status,
    ).toBe('approved');
  });

  it('fails a non-retryable mail failure at once, the application staying approved', async () => {
    const address = `final-${Date.now()}@example.com`;
    const { applicationId } = await apply({ contactEmail: address });
    await relay(applicationId, 'received', ['mail']);
    await approve(applicationId).expect(200);

    mail.failNext(new MailError('sender-rejected'));
    const [job] = await relay(applicationId, 'approved', ['mail'], 'failed');

    expect(job?.attemptsMade).toBe(1);
    expect(mailsTo(address)).toHaveLength(1);
    expect(
      (
        await prisma.vendorApplication.findUnique({
          where: { id: applicationId },
        })
      )?.status,
    ).toBe('approved');
  });
});
