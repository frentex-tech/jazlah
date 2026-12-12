import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Cards = { items: { id: string }[]; nextCursor: string | null };

/**
 * The admins' product list on the real database (#446): the category and text filters
 * and the categories' display order, each read page by page so the cursor is proven.
 *
 * Every read names this suite's vendor: other suites write products to the same
 * database while this one runs.
 */
describe('Admin product list (e2e)', () => {
  let app: INestApplication<App>;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let admin: TestUser;
  let owner: TestUser;
  let vendorId: string;
  /** Categories by display order: `first` and `tied` share 1, `last` has 5. */
  let first: string;
  let tied: string;
  let last: string;
  /** Product ids by category, in creation order. */
  const made: Record<string, string[]> = {};

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];

  /** Every page of the list under `query`, `limit` products at a time. */
  async function allPages(query: string, limit: number): Promise<string[]> {
    const ids: string[] = [];
    let cursor: string | null = null;
    do {
      const res = await catalog.http
        .get(
          `/v1/admin/products?vendorId=${vendorId}&limit=${limit}${query}${
            cursor === null ? '' : `&cursor=${cursor}`
          }`,
        )
        .set(...bearer(admin))
        .expect(200);
      const body = res.body as Cards;
      expect(body.items.length).toBeLessThanOrEqual(limit);
      ids.push(...body.items.map((card) => card.id));
      cursor = body.nextCursor;
    } while (cursor !== null);
    return ids;
  }

  const newestFirst = (categoryId: string): string[] =>
    [...made[categoryId]].reverse();

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    ({ vendorId, owner, admin } = await vendors.approvedVendor('admin-list'));
    const options = await catalog.options(admin);

    last = options.categoryId;
    // Two categories with the same number stand in the order of their ids.
    [first, tied] = [
      await catalog.listItem(admin, 'categories'),
      await catalog.listItem(admin, 'categories'),
    ].sort();
    for (const [id, sortOrder] of [
      [last, 5],
      [first, 1],
      [tied, 1],
    ] as const) {
      await catalog.http
        .patch(`/v1/admin/lists/categories/${id}`)
        .set(...bearer(admin))
        .send({ sortOrder })
        .expect(200);
    }

    // Created alternately, so "newest first" alone would mix the categories.
    const plan: [string, string][] = [
      [last, 'Hashi camel'],
      [first, 'Naimi carcass'],
      [tied, 'Minced beef'],
      [last, 'Hashi camel half'],
      [first, 'Najdi carcass'],
      [tied, 'Beef cubes'],
      [last, 'Hashi camel quarter'],
      [first, 'Harri carcass'],
    ];
    for (const [categoryId, en] of plan) {
      const id = await catalog.draft(owner, options, {
        categoryId,
        name: { ar: `منتج ${en}`, en },
      });
      (made[categoryId] ??= []).push(id);
    }
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  it('follows the categories’ display order, newest first inside one, whatever the page size', async () => {
    const expected = [
      ...newestFirst(first),
      ...newestFirst(tied),
      ...newestFirst(last),
    ];
    expect(expected).toHaveLength(8);

    for (const limit of [1, 2, 3, 5, 50]) {
      expect(await allPages('', limit)).toEqual(expected);
    }
  });

  it('moves with the display order an admin sets', async () => {
    await catalog.http
      .patch(`/v1/admin/lists/categories/${last}`)
      .set(...bearer(admin))
      .send({ sortOrder: 0 })
      .expect(200);

    expect(await allPages('', 3)).toEqual([
      ...newestFirst(last),
      ...newestFirst(first),
      ...newestFirst(tied),
    ]);

    await catalog.http
      .patch(`/v1/admin/lists/categories/${last}`)
      .set(...bearer(admin))
      .send({ sortOrder: 5 })
      .expect(200);
  });

  it('filters by category across pages', async () => {
    expect(await allPages(`&categoryId=${last}`, 1)).toEqual(newestFirst(last));
    expect(await allPages(`&categoryId=${first}`, 2)).toEqual(
      newestFirst(first),
    );
  });

  it('searches the names in both languages across pages, with the other filters', async () => {
    // "carcass" is in three products of one category, "beef" in two of another.
    expect(await allPages('&q=carcass', 1)).toEqual(newestFirst(first));
    expect(await allPages('&q=BEEF', 1)).toEqual(newestFirst(tied));
    // The Arabic name of every product starts with the same word.
    expect(await allPages(`&q=${encodeURIComponent('منتج')}`, 3)).toHaveLength(
      8,
    );
    expect(await allPages(`&q=camel&categoryId=${first}`, 5)).toEqual([]);
    expect(await allPages('&q=camel&status=published', 5)).toEqual([]);
    expect(await allPages('&q=nothing-is-called-this', 5)).toEqual([]);
  });

  it('keeps the review queue newest first across categories', async () => {
    const submitted = [made[last][0], made[first][0], made[last][1]];
    for (const id of submitted) {
      await catalog.http
        .post(`/v1/vendor/products/${id}/submit`)
        .set(...bearer(owner))
        .expect(200);
    }

    // By creation, not by category: the products were created in this order.
    expect(await allPages('&status=pending_review', 2)).toEqual(
      [...submitted].reverse(),
    );
  });

  it('refuses a search of one character and a category id that is not one', async () => {
    for (const query of ['q=a', 'categoryId=meat']) {
      const res = await catalog.http
        .get(`/v1/admin/products?${query}`)
        .set(...bearer(admin))
        .expect(400);
      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    }
  });
});
