import { ADMIN, buildStoriesUseCases, POST } from './stories-use-cases.fake';

describe('ListAdminStoriesUseCase', () => {
  it('filters by status (the review queue is pending), every story without one', async () => {
    const kit = buildStoriesUseCases();
    kit.orders.orders = [
      ...kit.orders.orders,
      { ...kit.orders.orders[0], id: 'order-2', number: 'JZ-261130-0002' },
    ];
    const approved = await kit.create.execute(POST);
    const pending = await kit.create.execute({ ...POST, orderId: 'order-2' });
    await kit.approve.execute(approved.story.id, ADMIN, '10.0.0.1');
    const all = { cursor: null, limit: 20 };

    const ids = async (status?: 'pending' | 'approved' | 'rejected') =>
      (await kit.listAdmin.execute({ status }, all)).items.map(
        (view) => view.story.id,
      );

    expect(await ids('pending')).toEqual([pending.story.id]);
    expect(await ids('approved')).toEqual([approved.story.id]);
    expect(await ids('rejected')).toEqual([]);
    expect(await ids()).toEqual([pending.story.id, approved.story.id]);
  });
});
