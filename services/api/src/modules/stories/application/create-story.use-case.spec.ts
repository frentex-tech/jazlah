import { ErrorCode } from '@common/errors/error-code.enum';
import {
  buildStoriesUseCases,
  CUSTOMER,
  OTHER_CUSTOMER,
  POST,
  refusal,
  VENDOR,
} from './stories-use-cases.fake';

describe('CreateStoryUseCase', () => {
  it('posts a pending story for a delivered order, with the first name, the order and its store', async () => {
    const kit = buildStoriesUseCases();

    const view = await kit.create.execute(POST);

    expect(view).toMatchObject({
      story: {
        userId: CUSTOMER,
        orderId: 'order-1',
        orderNumber: 'JZ-261130-0001',
        vendorId: VENDOR,
        mediaId: 'photo-1',
        mediaKind: 'photo',
        authorName: 'خالد',
        caption: 'وصل طازج',
        status: 'pending',
        rejectionReason: null,
        reviewedAt: null,
      },
      mediaUrl: 'https://cdn.test/photo-1',
      vendor: {
        id: VENDOR,
        name: { ar: 'ملحمة النخبة', en: 'Al Nokhba Butchery' },
        logoUrl: 'https://cdn.test/logo-1',
      },
    });
  });

  it('accepts a collected pickup order and marks an MP4 as a video', async () => {
    const kit = buildStoriesUseCases();
    kit.orders.orders = kit.orders.orders.map((order) => ({
      ...order,
      status: 'collected',
    }));
    kit.media.files = [
      ...kit.media.files,
      {
        id: 'video-1',
        ownerId: CUSTOMER,
        purpose: 'stories.media',
        isReady: true,
        contentType: 'video/mp4',
        durationMs: null,
      },
    ];

    const view = await kit.create.execute({ ...POST, mediaId: 'video-1' });

    expect(view.story.mediaKind).toBe('video');
  });

  it.each(['new', 'confirmed', 'out_for_delivery', 'cancelled'])(
    'refuses an order still %s: STORY_ORDER_NOT_DELIVERED',
    async (status) => {
      const kit = buildStoriesUseCases();
      kit.orders.orders = kit.orders.orders.map((order) => ({
        ...order,
        status,
      }));

      expect(await refusal(kit.create.execute(POST))).toEqual({
        code: ErrorCode.STORY_ORDER_NOT_DELIVERED,
        details: { status },
      });
      expect(kit.stories.rows).toEqual([]);
    },
  );

  it('answers NOT_FOUND for another customer’s order', async () => {
    const kit = buildStoriesUseCases();

    expect(
      await refusal(kit.create.execute({ ...POST, userId: OTHER_CUSTOMER })),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
  });

  it.each([
    ['missing', 'nothing'],
    ['another customer’s', 'theirs'],
    ['another purpose’s', 'logo-1'],
  ])('answers MEDIA_NOT_FOUND for a %s file', async (_label, mediaId) => {
    const kit = buildStoriesUseCases();
    kit.media.files = [
      ...kit.media.files,
      {
        id: 'theirs',
        ownerId: OTHER_CUSTOMER,
        purpose: 'stories.media',
        isReady: true,
        contentType: 'image/jpeg',
        durationMs: null,
      },
    ];

    expect(await refusal(kit.create.execute({ ...POST, mediaId }))).toEqual({
      code: ErrorCode.MEDIA_NOT_FOUND,
      details: { mediaId },
    });
  });

  it('answers MEDIA_NOT_READY for a file not confirmed yet', async () => {
    const kit = buildStoriesUseCases();
    kit.media.files = kit.media.files.map((file) => ({
      ...file,
      isReady: false,
    }));

    expect(await refusal(kit.create.execute(POST))).toEqual({
      code: ErrorCode.MEDIA_NOT_READY,
      details: { mediaId: 'photo-1' },
    });
  });

  it('refuses a second story of the order: STORY_ALREADY_EXISTS', async () => {
    const kit = buildStoriesUseCases();
    await kit.create.execute(POST);

    expect(await refusal(kit.create.execute(POST))).toMatchObject({
      code: ErrorCode.STORY_ALREADY_EXISTS,
    });
    expect(kit.stories.rows).toHaveLength(1);
  });

  it('publishes at once and awards the bonus under post-moderation', async () => {
    const kit = buildStoriesUseCases();
    kit.settings.current = { moderation: 'post', visibilityHours: 24 };

    const { story } = await kit.create.execute(POST);

    expect(story).toMatchObject({
      authorType: 'customer',
      status: 'approved',
      publishedAt: kit.clock.now(),
    });
    expect(kit.bonus.awarded).toEqual([
      { userId: POST.userId, storyId: story.id },
    ]);
  });
});
