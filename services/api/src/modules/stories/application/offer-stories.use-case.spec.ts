import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ADMIN,
  buildStoriesUseCases,
  PLATFORM,
  refusal,
  STORIES_NOW,
  VENDOR,
  VENDOR_STAFF,
} from './stories-use-cases.fake';

const DAY_LATER = new Date(STORIES_NOW.getTime() + 24 * 3_600_000);
const VENDOR_POST = {
  userId: VENDOR_STAFF,
  mediaId: 'vendor-video-1',
  caption: 'عرض الويكند',
  link: { kind: 'product', id: 'product-1' },
} as const;

describe('CreateVendorStoryUseCase', () => {
  it('posts a pending vendor story under pre-moderation, with its video length and link', async () => {
    const kit = buildStoriesUseCases();

    const { story } = await kit.createVendor.execute(VENDOR, VENDOR_POST);

    expect(story).toMatchObject({
      authorType: 'vendor',
      vendorId: VENDOR,
      orderId: null,
      authorName: 'ملحمة النخبة',
      mediaKind: 'video',
      mediaDurationMs: 12_000,
      link: { kind: 'product', id: 'product-1' },
      status: 'pending',
      publishedAt: null,
      expiresAt: null,
    });
    expect(kit.bonus.awarded).toEqual([]);
  });

  it('refuses a file already behind a pending or showing story of the store, not an expired one', async () => {
    const kit = buildStoriesUseCases();
    await kit.createVendor.execute(VENDOR, VENDOR_POST);

    await expect(
      kit.createVendor.execute(VENDOR, VENDOR_POST),
    ).rejects.toMatchObject({
      code: ErrorCode.STORY_MEDIA_IN_USE,
      details: { mediaId: VENDOR_POST.mediaId },
    });

    kit.stories.rows = kit.stories.rows.map((row) => ({
      ...row,
      status: 'approved',
      expiresAt: STORIES_NOW,
    }));
    await kit.createVendor.execute(VENDOR, VENDOR_POST);
  });

  it('publishes at once under post-moderation, for the visibility hours', async () => {
    const kit = buildStoriesUseCases();
    kit.settings.current = { moderation: 'post', visibilityHours: 24 };

    const { story } = await kit.createVendor.execute(VENDOR, VENDOR_POST);

    expect(story).toMatchObject({
      status: 'approved',
      publishedAt: STORIES_NOW,
      expiresAt: DAY_LATER,
    });
  });

  it("refuses a link to another store's product or an unknown store, and another user's file", async () => {
    const kit = buildStoriesUseCases();
    kit.links.products.set('product-2', PLATFORM);
    const notFound = {
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'link.id', constraints: ['notFound'] }],
    };

    expect(
      await refusal(
        kit.createVendor.execute(VENDOR, {
          ...VENDOR_POST,
          link: { kind: 'product', id: 'product-2' },
        }),
      ),
    ).toEqual(notFound);
    expect(
      await refusal(
        kit.createVendor.execute(VENDOR, {
          ...VENDOR_POST,
          link: { kind: 'store', id: PLATFORM },
        }),
      ),
    ).toEqual(notFound);
    expect(
      await refusal(
        kit.createVendor.execute(VENDOR, {
          ...VENDOR_POST,
          mediaId: 'photo-1',
        }),
      ),
    ).toMatchObject({ code: ErrorCode.MEDIA_NOT_FOUND });
    expect(kit.stories.rows).toEqual([]);
  });
});

describe('CreatePlatformStoryUseCase', () => {
  it("publishes Jazlah's story at once, even under pre-moderation, audited", async () => {
    const kit = buildStoriesUseCases();

    const { story } = await kit.createPlatform.execute({
      userId: ADMIN,
      mediaId: 'admin-photo-1',
      caption: null,
      link: { kind: 'store', id: VENDOR },
    });

    expect(story).toMatchObject({
      authorType: 'platform',
      vendorId: PLATFORM,
      authorName: 'جزلة',
      status: 'approved',
      reviewedBy: ADMIN,
      publishedAt: STORIES_NOW,
      expiresAt: DAY_LATER,
      link: { kind: 'store', id: VENDOR },
    });
    expect(kit.audit.rows).toMatchObject([
      { actorId: ADMIN, action: 'stories.story.posted', entityId: story.id },
    ]);
  });

  it("answers SERVICE_UNAVAILABLE without Jazlah's store", async () => {
    const kit = buildStoriesUseCases();
    kit.vendors.platformId = null;

    expect(
      await refusal(
        kit.createPlatform.execute({
          userId: ADMIN,
          mediaId: 'admin-photo-1',
          caption: null,
          link: null,
        }),
      ),
    ).toMatchObject({ code: ErrorCode.SERVICE_UNAVAILABLE });
  });
});
