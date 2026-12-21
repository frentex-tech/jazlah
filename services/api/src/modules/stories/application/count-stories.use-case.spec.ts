import {
  ADMIN,
  buildStoriesUseCases,
  POST,
  STORIES_NOW,
} from './stories-use-cases.fake';

describe('CountStoriesUseCase', () => {
  it('gives the counts, the stories published this Riyadh week, the average review time and the points', async () => {
    const kit = buildStoriesUseCases();
    kit.orders.orders = [1, 2, 3].map((n) => ({
      ...kit.orders.orders[0],
      id: `order-${n}`,
    }));
    // The fake repository posts one second apart from 09:00; reviews at 12:00.
    const approved = await kit.create.execute(POST);
    const rejected = await kit.create.execute({ ...POST, orderId: 'order-2' });
    await kit.create.execute({ ...POST, orderId: 'order-3' });
    await kit.approve.execute(approved.story.id, ADMIN, '10.0.0.1');
    await kit.reject.execute(rejected.story.id, 'غير واضحة', ADMIN, '10.0.0.1');
    // A story published last week (2026-11-30 is a Monday; the week began Sunday 29th, 00:00 Riyadh), expired since.
    kit.stories.rows = [
      ...kit.stories.rows,
      {
        ...kit.stories.rows[0],
        id: 'story-old',
        status: 'approved',
        publishedAt: new Date('2026-11-28T20:59:00.000Z'),
        expiresAt: new Date('2026-11-29T20:59:00.000Z'),
        reviewedAt: null,
      },
    ];

    expect(await kit.counts.execute()).toEqual({
      pending: 1,
      approved: 1,
      expired: 1,
      rejected: 1,
      hidden: 0,
      publishedThisWeek: 1,
      avgReviewMinutes: 180,
      pointsAwarded: 50,
    });
    expect(STORIES_NOW.getUTCDay()).toBe(1);
  });

  it('answers a null review time when nothing was reviewed', async () => {
    const kit = buildStoriesUseCases();

    expect(await kit.counts.execute()).toMatchObject({
      publishedThisWeek: 0,
      avgReviewMinutes: null,
      pointsAwarded: 0,
    });
  });
});
