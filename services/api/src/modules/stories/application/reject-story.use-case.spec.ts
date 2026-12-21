import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ADMIN,
  buildStoriesUseCases,
  POST,
  refusal,
  STORIES_NOW,
} from './stories-use-cases.fake';

describe('RejectStoryUseCase', () => {
  it('rejects a pending story with the reason, under its row lock, audited', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);

    const view = await kit.reject.execute(
      story.id,
      'الصورة غير واضحة',
      ADMIN,
      '10.0.0.1',
    );

    expect(view.story).toMatchObject({
      status: 'rejected',
      rejectionReason: 'الصورة غير واضحة',
      reviewedBy: ADMIN,
      reviewedAt: STORIES_NOW,
    });
    expect(kit.stories.locks).toBe(1);
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'stories.story.rejected',
        entity: 'story',
        entityId: story.id,
        entityLabel: story.authorName,
        before: { status: 'pending' },
        after: { status: 'rejected', reason: 'الصورة غير واضحة' },
        ip: '10.0.0.1',
      },
    ]);
  });

  it('refuses a story already approved (STORY_ALREADY_REVIEWED) and an unknown one (NOT_FOUND)', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);
    await kit.approve.execute(story.id, ADMIN, '10.0.0.1');

    expect(
      await refusal(kit.reject.execute(story.id, 'لا', ADMIN, '10.0.0.1')),
    ).toEqual({
      code: ErrorCode.STORY_ALREADY_REVIEWED,
      details: { status: 'approved' },
    });
    expect(
      await refusal(kit.reject.execute('story-9999', 'لا', ADMIN, '10.0.0.1')),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect((await kit.get.execute(story.id)).story.rejectionReason).toBeNull();
  });
});
