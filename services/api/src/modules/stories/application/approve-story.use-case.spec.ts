import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ADMIN,
  buildStoriesUseCases,
  POST,
  refusal,
  STORIES_NOW,
} from './stories-use-cases.fake';

describe('ApproveStoryUseCase', () => {
  it('approves a pending story under its row lock, audited', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);

    const view = await kit.approve.execute(story.id, ADMIN);

    expect(view.story).toMatchObject({
      status: 'approved',
      rejectionReason: null,
      reviewedBy: ADMIN,
      reviewedAt: STORIES_NOW,
    });
    expect(kit.stories.locks).toBe(1);
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'stories.story.approved',
        entity: 'story',
        entityId: story.id,
      },
    ]);
  });

  it('refuses a story already reviewed (STORY_ALREADY_REVIEWED) and an unknown one (NOT_FOUND), nothing audited', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);
    await kit.reject.execute(story.id, 'غير واضحة', ADMIN);
    kit.audit.rows = [];

    expect(await refusal(kit.approve.execute(story.id, ADMIN))).toEqual({
      code: ErrorCode.STORY_ALREADY_REVIEWED,
      details: { status: 'rejected' },
    });
    expect(
      await refusal(kit.approve.execute('story-9999', ADMIN)),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(kit.audit.rows).toEqual([]);
    expect((await kit.get.execute(story.id)).story.status).toBe('rejected');
  });

  it('publishes for the visibility hours and awards the customer once', async () => {
    const kit = buildStoriesUseCases();
    kit.settings.current = { moderation: 'pre', visibilityHours: 48 };
    const { story } = await kit.create.execute(POST);

    const view = await kit.approve.execute(story.id, ADMIN);

    expect(view.story).toMatchObject({
      publishedAt: STORIES_NOW,
      expiresAt: new Date(STORIES_NOW.getTime() + 48 * 3_600_000),
    });
    expect(kit.bonus.awarded).toEqual([
      { userId: POST.userId, storyId: story.id },
    ]);
  });
});
