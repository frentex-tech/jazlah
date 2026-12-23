import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Item = { id: string };
type Popup = Item & { frequency: string };

const HOUR_MS = 3_600_000;
// 23:00 in Riyadh on 2026-12-20 (UTC+3).
const LATE_EVENING = new Date('2026-12-20T20:00:00.000Z');

/**
 * Content end to end (CMS-API-1): the `content` flag, a scheduled banner appearing and
 * disappearing on its time, the admin's banner, pop-up and page routes (validation,
 * audit), the customer's pop-ups per frequency across a Riyadh midnight and audience,
 * and the public pages. Writes the `content` flag on the shared settings row: serial phase.
 */
describe('Content (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let catalog: CatalogJourney;
  let admin: TestUser;
  let customer: TestUser;
  let imageId: string;
  let savedFeatures: unknown = {};
  const clock = new FixedClock(LATE_EVENING);
  const bannerIds: string[] = [];
  const popupIds: string[] = [];

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: CLOCK, useValue: clock },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, journey);
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag(true);
    admin = await journey.admin();
    customer = await journey.customer('cms');
    imageId = await journey.uploadedFile(admin, 'admin', 'cms.image', 'png');
  });

  afterAll(async () => {
    if (app === undefined) return;
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [...bannerIds, ...popupIds] } },
    });
    await prisma.cmsBanner.deleteMany({ where: { id: { in: bannerIds } } });
    await prisma.cmsPopup.deleteMany({ where: { id: { in: popupIds } } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await catalog.cleanUp();
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) =>
    prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", '{content}', ${on ? 'true' : 'false'}::jsonb)
      WHERE "singleton"`;
  const at = (offsetMs: number) => new Date(LATE_EVENING.getTime() + offsetMs);

  async function liveBannerIds(): Promise<string[]> {
    const res = await http().get('/v1/public/cms/banners').expect(200);
    return (res.body as { items: Item[] }).items
      .map((item) => item.id)
      .filter((id) => bannerIds.includes(id));
  }

  async function customerPopupIds(): Promise<string[]> {
    const res = await http()
      .get('/v1/customer/cms/popups')
      .set('Authorization', as(customer))
      .expect(200);
    return (res.body as { items: Popup[] }).items
      .map((item) => item.id)
      .filter((id) => popupIds.includes(id));
  }

  async function popup(body: Record<string, unknown>): Promise<string> {
    const res = await http()
      .post('/v1/admin/cms/popups')
      .set('Authorization', as(admin))
      .send({
        titleAr: 'عرض',
        titleEn: 'Offer',
        bodyAr: 'خصم على الذبائح',
        bodyEn: 'Whole animals off',
        ...body,
      })
      .expect(201);
    const id = (res.body as Item).id;
    popupIds.push(id);
    return id;
  }

  it('keeps optional phone images beside the wide ones', async () => {
    const send = (body: object) =>
      http()
        .post('/v1/admin/cms/banners')
        .set('Authorization', as(admin))
        .send({ imageArId: imageId, imageEnId: imageId, ...body });
    const phoneOf = async (id: string) => {
      const live = await http().get('/v1/public/cms/banners').expect(200);
      return (live.body as { items: Item[] }).items.find(
        (item) => item.id === id,
      );
    };

    const plain = (await send({}).expect(201)).body as Item;
    bannerIds.push(plain.id);
    expect(plain).toMatchObject({
      phoneImageArId: null,
      phoneImageEnId: null,
      phoneImageArUrl: null,
      phoneImageEnUrl: null,
    });
    expect(await phoneOf(plain.id)).toMatchObject({
      phoneImageArUrl: null,
      phoneImageEnUrl: null,
    });

    // One language alone is allowed; the other falls back to its wide image.
    await http()
      .patch(`/v1/admin/cms/banners/${plain.id}`)
      .set('Authorization', as(admin))
      .send({ phoneImageArId: imageId })
      .expect(200);
    expect(await phoneOf(plain.id)).toMatchObject({
      imageArUrl: expect.any(String) as string,
      phoneImageArUrl: expect.any(String) as string,
      phoneImageEnUrl: null,
    });

    // A change that does not name it keeps it; null takes it off.
    const kept = await http()
      .patch(`/v1/admin/cms/banners/${plain.id}`)
      .set('Authorization', as(admin))
      .send({ sortOrder: 4 })
      .expect(200);
    expect(kept.body).toMatchObject({ phoneImageArId: imageId });
    const cleared = await http()
      .patch(`/v1/admin/cms/banners/${plain.id}`)
      .set('Authorization', as(admin))
      .send({ phoneImageArId: null })
      .expect(200);
    expect(cleared.body).toMatchObject({
      phoneImageArId: null,
      phoneImageArUrl: null,
    });

    const unknown = '0b9e6a1d-0000-4000-8000-0000000000ff';
    const wrong = await send({ phoneImageEnId: unknown }).expect(404);
    expect(wrong.body).toMatchObject({
      error: { code: 'MEDIA_NOT_FOUND', details: { mediaId: unknown } },
    });
    await send({ phoneImageEnId: 'not-an-id' }).expect(400);

    await http()
      .delete(`/v1/admin/cms/banners/${plain.id}`)
      .set('Authorization', as(admin))
      .expect(204);
  });

  it('shows a scheduled banner from its start to its end, and audits it', async () => {
    clock.set(LATE_EVENING);
    const created = await http()
      .post('/v1/admin/cms/banners')
      .set('Authorization', as(admin))
      .send({
        imageArId: imageId,
        imageEnId: imageId,
        link: { kind: 'url', url: 'https://jazla-sa.com/eid' },
        startsAt: at(HOUR_MS).toISOString(),
        endsAt: at(2 * HOUR_MS).toISOString(),
        sortOrder: 3,
      })
      .expect(201);
    const banner = created.body as Item & {
      isLive: boolean;
      imageArUrl: string | null;
    };
    bannerIds.push(banner.id);
    expect(banner.isLive).toBe(false);
    expect(banner.imageArUrl).toEqual(expect.any(String));
    expect(await liveBannerIds()).toEqual([]);

    clock.set(at(HOUR_MS));
    expect(await liveBannerIds()).toEqual([banner.id]);
    const live = await http().get('/v1/public/cms/banners').expect(200);
    expect(
      (live.body as { items: (Item & { link: unknown })[] }).items.find(
        (item) => item.id === banner.id,
      )?.link,
    ).toEqual({ kind: 'url', id: null, url: 'https://jazla-sa.com/eid' });

    clock.set(at(2 * HOUR_MS));
    expect(await liveBannerIds()).toEqual([]);

    await http()
      .patch(`/v1/admin/cms/banners/${banner.id}`)
      .set('Authorization', as(admin))
      .send({ endsAt: null })
      .expect(200);
    expect(await liveBannerIds()).toEqual([banner.id]);
    await http()
      .patch(`/v1/admin/cms/banners/${banner.id}`)
      .set('Authorization', as(admin))
      .send({ isActive: false })
      .expect(200);
    expect(await liveBannerIds()).toEqual([]);

    const audit = await prisma.auditLog.findMany({
      where: { entityId: banner.id },
      select: { action: true, entityLabel: true, ip: true },
    });
    // R-A-4: a banner is named by its link (or «بانر #n»), with the address.
    for (const row of audit) {
      expect(row.entityLabel).toEqual(expect.any(String));
      expect(row.ip).toEqual(expect.any(String));
    }
    expect(audit.map((row) => row.action).sort()).toEqual([
      'cms.banner.created',
      'cms.banner.updated',
      'cms.banner.updated',
    ]);

    await http()
      .delete(`/v1/admin/cms/banners/${banner.id}`)
      .set('Authorization', as(admin))
      .expect(204);
    await http()
      .delete(`/v1/admin/cms/banners/${banner.id}`)
      .set('Authorization', as(admin))
      .expect(404);
  });

  it('refuses a link, window or image that does not fit', async () => {
    const send = (body: Record<string, unknown>) =>
      http()
        .post('/v1/admin/cms/banners')
        .set('Authorization', as(admin))
        .send({ imageArId: imageId, imageEnId: imageId, ...body });
    const store = await send({ link: { kind: 'store' } }).expect(400);
    expect(store.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'link.id', constraints: ['requiredForKind'] }],
    });
    const window = await send({
      startsAt: at(HOUR_MS).toISOString(),
      endsAt: at(HOUR_MS).toISOString(),
    }).expect(400);
    expect(window.body).toMatchObject({
      details: [{ field: 'endsAt', constraints: ['afterStartsAt'] }],
    });
    const other = await journey.uploadedFile(
      admin,
      'admin',
      'catalog.category-image',
      'png',
    );
    const wrong = await send({ imageArId: other }).expect(404);
    expect(wrong.body).toMatchObject({
      code: 'MEDIA_NOT_FOUND',
      details: { mediaId: other },
    });
    await http()
      .post('/v1/admin/cms/banners')
      .set('Authorization', as(customer))
      .send({ imageArId: imageId, imageEnId: imageId })
      .expect(403);
  });

  it('refuses a link to a product, category or store that does not exist', async () => {
    const missing = '00000000-0000-4000-8000-000000000000';
    for (const kind of ['product', 'category', 'store']) {
      const res = await http()
        .post('/v1/admin/cms/banners')
        .set('Authorization', as(admin))
        .send({
          imageArId: imageId,
          imageEnId: imageId,
          link: { kind, id: missing },
        })
        .expect(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'link.id', constraints: ['notFound'] }],
      });
    }
    const { vendorId } = await journey.approvedVendor('cms-link');
    const store = await http()
      .post('/v1/admin/cms/banners')
      .set('Authorization', as(admin))
      .send({
        imageArId: imageId,
        imageEnId: imageId,
        link: { kind: 'store', id: vendorId },
      })
      .expect(201);
    bannerIds.push((store.body as Item).id);

    const id = await popup({ frequency: 'every_open', isActive: false });
    const patched = await http()
      .patch(`/v1/admin/cms/popups/${id}`)
      .set('Authorization', as(admin))
      .send({ link: { kind: 'product', id: missing } })
      .expect(400);
    expect(patched.body).toMatchObject({
      details: [{ field: 'link.id', constraints: ['notFound'] }],
    });
  });

  it('lists what a link can open to a marketing-only role, as the link check decides (QA F-3)', async () => {
    const tag = randomUUID().slice(0, 8);
    const options = await catalog.options(admin);
    const shown = await journey.approvedVendor('cms-target');
    const suspended = await journey.approvedVendor('cms-target-held');
    const name = (label: string) => ({
      ar: `${label} ${tag}`,
      en: `${label} ${tag}`,
    });
    const product = await catalog.published(shown.owner, admin, options, {
      name: name('ذبيحة'),
    });
    const held = await catalog.published(suspended.owner, admin, options, {
      name: name('ذبيحة موقوفة'),
    });
    const [active, inactive] = await Promise.all(
      ['قسم', 'قسم مخفي'].map(async (label) => {
        const res = await http()
          .post('/v1/admin/lists/categories')
          .set('Authorization', as(admin))
          .send({ name: name(label) })
          .expect(201);
        return (res.body as Item).id;
      }),
    );
    // Not the catalog journey's: deleted below.
    await prisma.category.update({
      where: { id: inactive },
      data: { isActive: false },
    });
    await http()
      .post(`/v1/admin/vendors/${suspended.vendorId}/suspend`)
      .set('Authorization', as(admin))
      .send({ reason: 'شكاوى متكررة' })
      .expect(200);
    await prisma.vendor.updateMany({
      where: { id: { in: [shown.vendorId, suspended.vendorId] } },
      data: { nameAr: name('متجر').ar, nameEn: name('Store').en },
    });
    const roles = await Promise.all(
      [['marketing'], ['orders']].map((permissions, i) =>
        prisma.staffRole.create({
          data: { nameAr: `دور ${tag} ${i}`, nameEn: `Role ${i}`, permissions },
        }),
      ),
    );
    const member = async (label: string, roleId: string) => {
      const phone = journey.phone(`cms-${label}`);
      const user = await journey.signIn(phone, 'customer');
      await prisma.userAccess.create({
        data: { userId: user.userId, audience: 'admin' },
      });
      await prisma.staffMember.create({
        data: { userId: user.userId, name: `${label} ${tag}`, roleId },
      });
      return journey.signIn(phone, 'admin');
    };
    const targets = async (user: TestUser, type: string) =>
      (
        (
          await http()
            .get('/v1/admin/cms/link-targets')
            .query({ type, q: tag })
            .set('Authorization', as(user))
            .expect(200)
        ).body as { items: unknown[] }
      ).items;
    try {
      const marketing = await member('marketing', roles[0].id);
      const ordersDesk = await member('orders', roles[1].id);

      // The admin catalog is closed to the role, the picker is not.
      await http()
        .get('/v1/admin/vendors')
        .set('Authorization', as(marketing))
        .expect(403);
      expect(await targets(marketing, 'product')).toEqual([
        {
          id: product,
          name: name('ذبيحة'),
          vendorName: { ar: name('متجر').ar, en: name('Store').en },
        },
      ]);
      expect(await targets(marketing, 'category')).toEqual([
        { id: active, name: name('قسم'), vendorName: null },
      ]);
      expect(await targets(marketing, 'store')).toEqual([
        {
          id: shown.vendorId,
          name: { ar: name('متجر').ar, en: name('Store').en },
          vendorName: null,
        },
      ]);

      // Saved links keep their names whatever their state now (QA G-1).
      const named = await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'product', ids: `${held},${randomUUID()}` })
        .set('Authorization', as(marketing))
        .expect(200);
      expect((named.body as { items: unknown[] }).items).toEqual([
        {
          id: held,
          name: name('ذبيحة موقوفة'),
          vendorName: { ar: name('متجر').ar, en: name('Store').en },
        },
      ]);
      const namedCategory = await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'category', ids: inactive })
        .set('Authorization', as(marketing))
        .expect(200);
      expect((namedCategory.body as { items: unknown[] }).items).toEqual([
        { id: inactive, name: name('قسم مخفي'), vendorName: null },
      ]);
      const namedStore = await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'store', ids: suspended.vendorId })
        .set('Authorization', as(marketing))
        .expect(200);
      expect((namedStore.body as { items: unknown[] }).items).toEqual([
        {
          id: suspended.vendorId,
          name: { ar: name('متجر').ar, en: name('Store').en },
          vendorName: null,
        },
      ]);
      await http()
        .get('/v1/admin/cms/link-targets')
        .query({
          type: 'product',
          ids: Array.from({ length: 51 }, () => randomUUID()).join(','),
        })
        .set('Authorization', as(marketing))
        .expect(400);
      await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'product', ids: 'not-a-uuid' })
        .set('Authorization', as(marketing))
        .expect(400);

      // What the picker leaves out, a link refuses.
      for (const [kind, id] of [
        ['product', held],
        ['category', inactive],
        ['store', suspended.vendorId],
      ]) {
        const res = await http()
          .post('/v1/admin/cms/banners')
          .set('Authorization', as(admin))
          .send({ imageArId: imageId, imageEnId: imageId, link: { kind, id } })
          .expect(400);
        expect(res.body).toMatchObject({
          details: [{ field: 'link.id', constraints: ['notFound'] }],
        });
      }

      const refused = await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'product' })
        .set('Authorization', as(ordersDesk))
        .expect(403);
      expect(refused.body).toMatchObject({ code: 'PERMISSION_DENIED' });
      await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'vendor' })
        .set('Authorization', as(marketing))
        .expect(400);
      await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'product', ids: held })
        .set('Authorization', as(ordersDesk))
        .expect(403);
      await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'product' })
        .set('Authorization', as(customer))
        .expect(403);
      await http()
        .get('/v1/admin/cms/link-targets')
        .query({ type: 'product' })
        .expect(401);
    } finally {
      await prisma.staffMember.deleteMany({
        where: { name: { endsWith: tag } },
      });
      await prisma.staffRole.deleteMany({
        where: { id: { in: roles.map((role) => role.id) } },
      });
      await prisma.category.deleteMany({
        where: { id: { in: [active, inactive] } },
      });
    }
  });

  it('shows a once pop-up until seen, a daily one again after Riyadh midnight', async () => {
    clock.set(LATE_EVENING);
    const once = await popup({ frequency: 'once', audience: 'new' });
    const daily = await popup({ frequency: 'daily', imageId });
    const always = await popup({ frequency: 'every_open' });
    expect((await customerPopupIds()).sort()).toEqual(
      [once, daily, always].sort(),
    );

    for (const id of [once, daily, always]) {
      await http()
        .post(`/v1/customer/cms/popups/${id}/seen`)
        .set('Authorization', as(customer))
        .expect(204);
    }
    await http()
      .post(`/v1/customer/cms/popups/${daily}/seen`)
      .set('Authorization', as(customer))
      .expect(204);
    expect(await customerPopupIds()).toEqual([always]);

    // 00:30 in Riyadh: a new day for the daily one, still seen for the once one.
    clock.set(at(1.5 * HOUR_MS));
    expect((await customerPopupIds()).sort()).toEqual([daily, always].sort());

    const guest = await http().get('/v1/public/cms/popups').expect(200);
    const guestIds = (guest.body as { items: Popup[] }).items.map(
      (item) => item.id,
    );
    expect(guestIds).toEqual(expect.arrayContaining([once, daily, always]));

    await http()
      .post('/v1/customer/cms/popups/00000000-0000-4000-8000-000000000000/seen')
      .set('Authorization', as(customer))
      .expect(404);
  });

  it('answers NOT_FOUND when a pop-up not offered to the customer is marked seen', async () => {
    const off = await popup({ frequency: 'every_open', isActive: false });
    await http()
      .post(`/v1/customer/cms/popups/${off}/seen`)
      .set('Authorization', as(customer))
      .expect(404);
  });

  it('saves a static page with a growing version and serves it', async () => {
    const slug = 'about';
    const before = await prisma.cmsPage.findUnique({ where: { slug } });
    const save = (contentAr: string) =>
      http()
        .put(`/v1/admin/cms/pages/${slug}`)
        .set('Authorization', as(admin))
        .send({ contentAr, contentEn: '# About' })
        .expect(200);
    const first = (await save('# عن جزلة')).body as { version: number };
    const second = (await save('# عن جزلة\n\nنص')).body as { version: number };
    expect(second.version).toBe(first.version + 1);
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'cms.page.updated', entityLabel: slug },
      orderBy: { number: 'desc' },
    });
    expect(audit).toMatchObject({
      entityLabel: slug,
      before: { version: String(first.version) },
      after: { version: String(second.version), languages: 'ar' },
    });
    const page = await http().get(`/v1/public/pages/${slug}`).expect(200);
    expect(page.body).toMatchObject({
      slug,
      contentAr: '# عن جزلة\n\nنص',
      contentEn: '# About',
      version: second.version,
    });
    await http().get('/v1/public/pages/careers').expect(400);

    // A long page fits (Arabic text is 2 bytes a character); other routes keep the 100 KB limit.
    const long = 'ج'.repeat(50_000);
    await http()
      .put(`/v1/admin/cms/pages/${slug}`)
      .set('Authorization', as(admin))
      .send({ contentAr: long, contentEn: long })
      .expect(200);
    await http()
      .post('/v1/admin/cms/popups')
      .set('Authorization', as(admin))
      .send({
        titleAr: 'عرض',
        titleEn: 'Offer',
        bodyAr: long + long,
        bodyEn: 'x',
      })
      .expect(413);
    const saved = await prisma.cmsPage.findUniqueOrThrow({ where: { slug } });
    await prisma.auditLog.deleteMany({ where: { entityId: saved.id } });
    if (before === null) {
      await prisma.cmsPage.delete({ where: { slug } });
    } else {
      await prisma.cmsPage.update({
        where: { slug },
        data: {
          contentAr: before.contentAr,
          contentEn: before.contentEn,
          version: before.version,
        },
      });
    }
  });

  it('answers FEATURE_DISABLED while the flag is off', async () => {
    await setFlag(false);
    try {
      const res = await http().get('/v1/public/cms/banners').expect(404);
      expect((res.body as { code: string }).code).toBe('FEATURE_DISABLED');
      await http()
        .get('/v1/admin/cms/banners')
        .set('Authorization', as(admin))
        .expect(404);
    } finally {
      await setFlag(true);
    }
  });
});
