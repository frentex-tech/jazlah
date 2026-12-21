import { ADMIN, buildStoriesUseCases, POST } from './stories-use-cases.fake';

describe('story settings, views and counts', () => {
  it('reads the defaults and saves new settings, audited', async () => {
    const kit = buildStoriesUseCases();
    expect(await kit.getSettings.execute()).toEqual({
      moderation: 'pre',
      visibilityHours: 24,
    });

    await kit.updateSettings.execute(
      { moderation: 'post', visibilityHours: 48 },
      ADMIN,
    );

    expect(await kit.getSettings.execute()).toEqual({
      moderation: 'post',
      visibilityHours: 48,
    });
    expect(kit.audit.rows).toMatchObject([
      {
        actorId: ADMIN,
        action: 'stories.settings.updated',
        entityId: 'story-settings-1',
        before: { moderation: 'pre', visibilityHours: '24' },
        after: { moderation: 'post', visibilityHours: '48' },
      },
    ]);
  });

  it('counts views of live stories only', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);

    await expect(kit.view.execute(story.id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await kit.approve.execute(story.id, ADMIN, '10.0.0.1');
    await kit.view.execute(story.id);
    await kit.view.execute(story.id);

    expect((await kit.get.execute(story.id)).story.viewCount).toBe(2);
    expect(await kit.counts.execute()).toMatchObject({ approved: 1 });
  });
});
