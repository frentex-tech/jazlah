import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ADMIN,
  buildStoriesUseCases,
  POST,
  refusal,
} from './stories-use-cases.fake';

describe('HideStoryUseCase', () => {
  it('takes a published story out of the feed, audited, and it never comes back', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);
    await kit.approve.execute(story.id, ADMIN);

    const view = await kit.hide.execute(story.id, 'مخالفة', ADMIN);

    expect(view.story).toMatchObject({
      status: 'hidden',
      rejectionReason: 'مخالفة',
    });
    expect(kit.audit.rows.at(-1)).toMatchObject({
      action: 'stories.story.hidden',
      entityId: story.id,
    });
    expect(
      (await kit.listPublic.execute({ cursor: null, limit: 20 })).items,
    ).toEqual([]);
    expect(await refusal(kit.approve.execute(story.id, ADMIN))).toMatchObject({
      code: ErrorCode.STORY_ALREADY_REVIEWED,
    });
    expect(kit.bonus.awarded).toHaveLength(1);
  });

  it('refuses a pending story (STORY_NOT_PUBLISHED) and an unknown one (NOT_FOUND)', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);

    expect(
      await refusal(kit.hide.execute(story.id, 'مخالفة', ADMIN)),
    ).toMatchObject({ code: ErrorCode.STORY_NOT_PUBLISHED });
    expect(
      await refusal(kit.hide.execute('story-9999', 'مخالفة', ADMIN)),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(kit.audit.rows).toEqual([]);
  });
});
