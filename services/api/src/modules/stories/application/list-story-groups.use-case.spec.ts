import {
  ADMIN,
  buildStoriesUseCases,
  POST,
  STORIES_NOW,
  VENDOR,
  VENDOR_STAFF,
} from './stories-use-cases.fake';

async function seed() {
  const kit = buildStoriesUseCases();
  kit.settings.current = { moderation: 'post', visibilityHours: 24 };
  const customer = await kit.create.execute(POST);
  await kit.createVendor.execute(VENDOR, {
    userId: VENDOR_STAFF,
    mediaId: 'vendor-video-1',
    caption: null,
    link: null,
  });
  await kit.createPlatform.execute({
    userId: ADMIN,
    mediaId: 'admin-photo-1',
    caption: null,
    link: null,
  });
  return { kit, customer };
}

describe('ListStoryGroupsUseCase', () => {
  it('groups live stories by author, Jazlah first, while vendorStories is on', async () => {
    const { kit } = await seed();
    kit.feature.enabled = true;

    const groups = await kit.listGroups.execute();

    expect(groups.map((group) => [group.key, group.stories.length])).toEqual([
      ['platform', 1],
      [`vendor:${VENDOR}`, 1],
      [expect.stringMatching(/^customer:/), 1],
    ]);
  });

  it("shows customers' stories only while the flag is off, and none once expired", async () => {
    const { kit, customer } = await seed();

    expect(
      (await kit.listGroups.execute()).flatMap((group) =>
        group.stories.map((view) => view.story.id),
      ),
    ).toEqual([customer.story.id]);

    kit.clock.set(new Date(STORIES_NOW.getTime() + 24 * 3_600_000));
    expect(await kit.listGroups.execute()).toEqual([]);
    expect(
      (await kit.listPublic.execute({ cursor: null, limit: 20 })).items,
    ).toEqual([]);
  });
});
