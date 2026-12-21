import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { authConfig } from '@config/auth.config';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import {
  CAMPAIGN_AUDIENCE,
  CAMPAIGN_FEATURE,
  CAMPAIGNS,
  RunDueCampaignsUseCase,
} from '@modules/notifications';
import { CatalogJourney } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { testPhone } from './support/test-phone';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type CampaignBody = {
  id: string;
  status: string;
  scheduledAt: string | null;
  stats: {
    targeted: number;
    sent: number;
    failed: number;
    readCount: number;
    skipped: { dailyCap: number; noConsent: number };
  };
};
type InboxBody = {
  items: {
    type: string;
    data: { route: string; id: unknown; link?: unknown };
  }[];
};

/**
 * Marketing campaigns end to end (NOT-API-1): drafts and their refusals, the audience
 * (marketing consent, a device, never an App Review account), one batch run into the
 * inbox and push deliveries, and the one-campaign-a-day cap. The batch job is built here
 * with a fixed clock at 13:00 Riyadh, so the quiet hours never decide the result; its
 * delivery jobs are recorded, not queued. Segments use a city of this run only, so the
 * audience never reaches another suite's customers. Writes the `campaigns` flag on the
 * shared settings row: serial phase.
 */
describe('Campaigns (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let customer: TestUser;
  let savedFeatures: unknown = {};
  const city = `e2e-${randomUUID().slice(0, 8)}`;
  const reviewPhone = testPhone(`campaign-review-${randomUUID()}`);
  const otherUserIds: string[] = [];
  let catalog: CatalogJourney;
  let productId: string;
  let categoryId: string;
  // 13:00 in Riyadh, after every scheduled time this suite sets.
  const midday = new Date('2030-01-15T10:00:00Z');
  const enqueued: unknown[] = [];

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        {
          provide: authConfig.KEY,
          useValue: {
            ...authConfig(),
            reviewAccounts: [{ phone: reviewPhone, code: '135790' }],
          },
        },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag(true);
    // A published product and an active category to link to (A-7).
    const vendor = await journey.approvedVendor('campaign-vendor');
    admin = vendor.admin;
    catalog = new CatalogJourney(app, journey);
    const options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
    categoryId = options.categoryId;
    customer = await journey.customer('campaign');
    await reachable(customer.userId);
    // An App Review account, otherwise eligible: never in an audience.
    await reachable(await otherUser(reviewPhone));
    // Eligible but without a device, and with a device but no consent.
    await reachable(await otherUser(), { device: false });
    await reachable(await otherUser(), { consent: false });
  });

  afterAll(async () => {
    if (app === undefined) return;
    await prisma.campaign.deleteMany({
      where: { segmentCity: city },
    });
    await prisma.auditLog.deleteMany({
      where: { action: { startsWith: 'campaign.' }, actorId: admin?.userId },
    });
    await prisma.consentRecord.deleteMany({
      where: { userId: { in: otherUserIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: otherUserIds } } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await catalog?.cleanUp();
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{campaigns}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;

  async function otherUser(phone = testPhone(`campaign-${randomUUID()}`)) {
    const { id } = await prisma.user.create({ data: { phone } });
    otherUserIds.push(id);
    return id;
  }

  async function reachable(
    userId: string,
    { device = true, consent = true } = {},
  ): Promise<void> {
    await prisma.customerAddress.create({
      data: { userId, label: 'Home', latitude: 24.7, longitude: 46.7, city },
    });
    if (consent)
      await prisma.consentRecord.create({
        data: {
          userId,
          kind: 'marketing',
          granted: true,
          sequence: 1,
          source: 'customer',
        },
      });
    if (device)
      await prisma.device.create({
        data: {
          userId,
          token: `test-campaign-${randomUUID()}`,
          platform: 'ios',
          appVersion: '1.0.0',
        },
      });
  }

  const draft = (extra: Record<string, unknown> = {}) =>
    http()
      .post('/v1/admin/campaigns')
      .set('Authorization', as(admin))
      .send({
        titleAr: 'عرض',
        titleEn: 'Offer',
        bodyAr: 'خصم على الذبائح',
        bodyEn: 'Discount on whole animals',
        segment: { kind: 'city', city },
        ...extra,
      });

  /** The batch job at 13:00 Riyadh, after moving every scheduled campaign of this suite before it. */
  async function runDue(): Promise<void> {
    await prisma.campaign.updateMany({
      where: { segmentCity: city, status: 'scheduled' },
      data: { scheduledAt: new Date(midday.getTime() - 60_000) },
    });
    await new RunDueCampaignsUseCase(
      app.get(CAMPAIGNS),
      app.get(CAMPAIGN_AUDIENCE),
      app.get(CAMPAIGN_FEATURE),
      app.get(TransactionRunner),
      new FixedClock(midday),
      {
        add: (_name: string, data: unknown) => {
          enqueued.push(data);
          return Promise.resolve(Object.create(null) as never);
        },
      },
    ).execute(new AbortController().signal);
  }

  it('refuses the routes while the campaigns flag is off, and to customers', async () => {
    await setFlag(false);
    try {
      const res = await http()
        .get('/v1/admin/campaigns')
        .set('Authorization', as(admin))
        .expect(404);
      expect(res.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'campaigns' },
      });
    } finally {
      await setFlag(true);
    }
    await http()
      .get('/v1/admin/campaigns')
      .set('Authorization', as(customer))
      .expect(403);
    await http().get('/v1/admin/campaigns').expect(401);
  });

  it('refuses a segment without the field its kind needs', async () => {
    const res = await draft({ segment: { kind: 'city' } }).expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await draft({ segment: { kind: 'ordered_within_days' } }).expect(400);
    await draft({ link: { kind: 'video', id: productId } }).expect(400);
  });

  it('counts only consenting customers with a device, never an App Review account', async () => {
    const res = await http()
      .post('/v1/admin/campaigns/audience-preview')
      .set('Authorization', as(admin))
      .send({ segment: { kind: 'city', city } })
      .expect(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('edits and deletes a draft, then refuses both once it is scheduled', async () => {
    const created = (await draft().expect(201)).body as CampaignBody;
    expect(created).toMatchObject({ status: 'draft', scheduledAt: null });
    const patched = await http()
      .patch(`/v1/admin/campaigns/${created.id}`)
      .set('Authorization', as(admin))
      .send({ titleEn: 'Weekend offer' })
      .expect(200);
    expect(patched.body).toMatchObject({
      titleEn: 'Weekend offer',
      titleAr: 'عرض',
    });
    await http()
      .delete(`/v1/admin/campaigns/${created.id}`)
      .set('Authorization', as(admin))
      .expect(204);
    await http()
      .get(`/v1/admin/campaigns/${created.id}`)
      .set('Authorization', as(admin))
      .expect(404);

    const other = (await draft().expect(201)).body as CampaignBody;
    await http()
      .post(`/v1/admin/campaigns/${other.id}/send`)
      .set('Authorization', as(admin))
      .send({ scheduledAt: '2020-01-01T10:00:00.000Z' })
      .expect(400);
    const scheduled = await http()
      .post(`/v1/admin/campaigns/${other.id}/send`)
      .set('Authorization', as(admin))
      .send({})
      .expect(200);
    expect(scheduled.body).toMatchObject({ status: 'scheduled' });
    for (const call of [
      http().patch(`/v1/admin/campaigns/${other.id}`).send({ titleEn: 'x' }),
      http().delete(`/v1/admin/campaigns/${other.id}`),
      http().post(`/v1/admin/campaigns/${other.id}/send`).send({}),
    ]) {
      const res = await call.set('Authorization', as(admin)).expect(409);
      expect(res.body).toMatchObject({ code: 'CAMPAIGN_NOT_EDITABLE' });
    }
    const cancelled = await http()
      .post(`/v1/admin/campaigns/${other.id}/cancel`)
      .set('Authorization', as(admin))
      .expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled' });
    const again = await http()
      .post(`/v1/admin/campaigns/${other.id}/cancel`)
      .set('Authorization', as(admin))
      .expect(409);
    // Cancelled: each call says so, never "already sending" or "sent or scheduled" (A-9).
    expect(again.body).toMatchObject({
      code: 'CAMPAIGN_CANCELLED',
      message: 'الحملة ملغاة',
    });
    for (const call of [
      http().patch(`/v1/admin/campaigns/${other.id}`).send({ titleEn: 'x' }),
      http().delete(`/v1/admin/campaigns/${other.id}`),
      http().post(`/v1/admin/campaigns/${other.id}/send`).send({}),
    ]) {
      const res = await call.set('Authorization', as(admin)).expect(409);
      expect(res.body).toMatchObject({ code: 'CAMPAIGN_CANCELLED' });
    }
    // Every campaign.* entry names the campaign.
    const entries = await prisma.auditLog.findMany({
      where: { entityId: { in: [created.id, other.id] } },
      select: { action: true, entityLabel: true },
    });
    expect(entries.length).toBeGreaterThanOrEqual(5);
    expect(new Set(entries.map((entry) => entry.entityLabel))).toEqual(
      new Set(['عرض']),
    );
  });

  it('refuses a link to a product or category that does not exist, and accepts real ones (A-7)', async () => {
    for (const link of [
      { kind: 'product', id: randomUUID() },
      { kind: 'category', id: randomUUID() },
    ]) {
      const res = await draft({ link }).expect(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'link.id', constraints: ['notFound'] }],
      });
    }
    const made = (
      await draft({ link: { kind: 'category', id: categoryId } }).expect(201)
    ).body as CampaignBody;
    const res = await http()
      .patch(`/v1/admin/campaigns/${made.id}`)
      .set('Authorization', as(admin))
      .send({ link: { kind: 'product', id: randomUUID() } })
      .expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await http()
      .patch(`/v1/admin/campaigns/${made.id}`)
      .set('Authorization', as(admin))
      .send({ link: { kind: 'product', id: productId } })
      .expect(200);
  });

  it('moves a time with seconds in the quiet hours to exactly 09:00:00 Riyadh (A-8)', async () => {
    const made = (await draft().expect(201)).body as CampaignBody;
    const res = await http()
      .post(`/v1/admin/campaigns/${made.id}/send`)
      .set('Authorization', as(admin))
      .send({ scheduledAt: '2031-03-02T05:59:59.000Z' })
      .expect(200);
    expect(res.body).toMatchObject({ scheduledAt: '2031-03-02T06:00:00.000Z' });
    await http()
      .post(`/v1/admin/campaigns/${made.id}/cancel`)
      .set('Authorization', as(admin))
      .expect(200);
  });

  it('sends a campaign to the inbox and a push delivery, never to the App Review account, once a day', async () => {
    const preview = await http()
      .post('/v1/admin/campaigns/audience-preview')
      .set('Authorization', as(admin))
      .send({ segment: { kind: 'city', city } })
      .expect(200);
    const first = (
      await draft({ link: { kind: 'product', id: productId } }).expect(201)
    ).body as CampaignBody;
    await http()
      .post(`/v1/admin/campaigns/${first.id}/send`)
      .set('Authorization', as(admin))
      .send({})
      .expect(200);
    // The flag is the kill switch: off, the job leaves the campaign scheduled.
    await setFlag(false);
    try {
      await runDue();
    } finally {
      await setFlag(true);
    }
    expect(
      (await prisma.campaign.findUnique({ where: { id: first.id } }))?.status,
    ).toBe('scheduled');
    expect(enqueued).toHaveLength(0);
    await runDue();

    const sent = (
      await http()
        .get(`/v1/admin/campaigns/${first.id}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as CampaignBody;
    expect(sent).toMatchObject({
      status: 'sent',
      stats: {
        targeted: 1,
        sent: 0,
        failed: 0,
        readCount: 0,
        skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 },
      },
    });
    // The preview counts exactly who the campaign then reached.
    expect(sent.stats.targeted).toBe((preview.body as { count: number }).count);
    expect(
      await prisma.notification.count({ where: { campaignId: first.id } }),
    ).toBe(sent.stats.targeted);
    const review = await prisma.user.findUnique({
      where: { phone: reviewPhone },
    });
    expect(
      await prisma.campaignRecipient.count({
        where: { campaignId: first.id, userId: review?.id },
      }),
    ).toBe(0);
    expect(
      await prisma.notification.count({
        where: { campaignId: first.id, userId: { not: customer.userId } },
      }),
    ).toBe(0);
    const deliveries = await prisma.notificationDelivery.findMany({
      where: { notification: { campaignId: first.id } },
    });
    expect(deliveries.map((row) => row.channel)).toEqual(['push']);
    expect(enqueued).toEqual([{ id: deliveries[0].id }]);

    const inbox = (
      await http()
        .get('/v1/customer/notifications')
        .set('Authorization', as(customer))
        .expect(200)
    ).body as InboxBody;
    expect(inbox.items).toEqual([
      expect.objectContaining({
        type: 'campaign',
        data: {
          route: 'campaign',
          id: first.id,
          link: { kind: 'product', id: productId },
        },
      }),
    ]);
    for (const item of inbox.items) {
      expect(typeof item.data.id).toBe('string');
      expect(item.data.id).not.toBe('');
    }

    // A second campaign the same Riyadh day skips the customer.
    const second = (await draft().expect(201)).body as CampaignBody;
    await http()
      .post(`/v1/admin/campaigns/${second.id}/send`)
      .set('Authorization', as(admin))
      .send({})
      .expect(200);
    await runDue();
    expect(
      await prisma.campaignRecipient.findMany({
        where: { campaignId: second.id },
        select: { status: true },
      }),
    ).toEqual([{ status: 'skipped' }]);
    // The admin sees why nothing went out: the cap, not a failure.
    expect(
      (
        (
          await http()
            .get(`/v1/admin/campaigns/${second.id}`)
            .set('Authorization', as(admin))
            .expect(200)
        ).body as CampaignBody
      ).stats,
    ).toMatchObject({
      targeted: 1,
      sent: 0,
      failed: 0,
      skipped: { dailyCap: 1, noConsent: 0, unreachable: 0 },
    });
    expect(
      await prisma.notification.count({ where: { campaignId: second.id } }),
    ).toBe(0);
    expect(enqueued).toHaveLength(1);

    const list = await http()
      .get('/v1/admin/campaigns')
      .set('Authorization', as(admin))
      .expect(200);
    expect(
      (list.body as { items: CampaignBody[] }).items.map((item) => item.id),
    ).toEqual(expect.arrayContaining([first.id, second.id]));
    const scheduled = await prisma.auditLog.findMany({
      where: { entityId: first.id, action: 'campaign.scheduled' },
      select: { entityLabel: true, ip: true, before: true, after: true },
    });
    expect(scheduled).toHaveLength(1);
    // R-A-4: the title, the address and the send time in before/after.
    expect(scheduled[0]).toMatchObject({
      entityLabel: expect.any(String) as unknown,
      ip: expect.any(String) as unknown,
      before: { status: 'draft', scheduledAt: null },
      after: { status: 'scheduled' },
    });
    expect(
      (scheduled[0].after as { scheduledAt: string | null }).scheduledAt,
    ).not.toBeNull();
  });

  it('skips a customer blocked after the snapshot, by the same rule as the snapshot (A-10)', async () => {
    const blocked = await journey.customer('campaign-blocked');
    await reachable(blocked.userId);
    const campaign = (await draft().expect(201)).body as CampaignBody;
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { status: 'sending', scheduledAt: midday },
    });
    await prisma.campaignRecipient.create({
      data: { campaignId: campaign.id, userId: blocked.userId },
    });
    await prisma.user.update({
      where: { id: blocked.userId },
      data: { disabledAt: new Date() },
    });
    const before = enqueued.length;
    await runDue();
    expect(
      await prisma.campaignRecipient.findMany({
        where: { campaignId: campaign.id },
        select: { status: true, skipReason: true },
      }),
    ).toEqual([{ status: 'skipped', skipReason: 'unreachable' }]);
    expect(enqueued).toHaveLength(before);
    const stats = (
      await http()
        .get(`/v1/admin/campaigns/${campaign.id}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as CampaignBody;
    expect(stats).toMatchObject({
      stats: { skipped: { dailyCap: 0, noConsent: 0, unreachable: 1 } },
    });
    expect(
      await prisma.notification.count({ where: { campaignId: campaign.id } }),
    ).toBe(0);
  });

  it('skips a customer who withdrew marketing consent after the snapshot', async () => {
    const withdrawn = await journey.customer('campaign-withdrawn');
    await reachable(withdrawn.userId);
    const campaign = (await draft().expect(201)).body as CampaignBody;
    // Sending started with the customer in the snapshot; the batch has not run yet.
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { status: 'sending', scheduledAt: midday },
    });
    await prisma.campaignRecipient.create({
      data: { campaignId: campaign.id, userId: withdrawn.userId },
    });
    await http()
      .put('/v1/customer/profile/marketing-consent')
      .set('Authorization', as(withdrawn))
      .send({ granted: false })
      .expect(200);
    const before = enqueued.length;
    await runDue();
    expect(
      await prisma.campaignRecipient.findMany({
        where: { campaignId: campaign.id },
        select: { status: true, skipReason: true },
      }),
    ).toEqual([{ status: 'skipped', skipReason: 'no_consent' }]);
    expect(enqueued).toHaveLength(before);
    const sent = (
      await http()
        .get(`/v1/admin/campaigns/${campaign.id}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as CampaignBody;
    expect(sent).toMatchObject({
      status: 'sent',
      stats: {
        targeted: 1,
        sent: 0,
        skipped: { dailyCap: 0, noConsent: 1, unreachable: 0 },
      },
    });
  });
});
