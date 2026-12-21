import { ADMIN, buildStoriesUseCases, POST } from './stories-use-cases.fake';

describe('ListPublicStoriesUseCase', () => {
  it('shows approved stories only, with their file and store', async () => {
    const kit = buildStoriesUseCases();
    kit.orders.orders = [1, 2, 3].map((n) => ({
      ...kit.orders.orders[0],
      id: `order-${n}`,
    }));
    const approved = await kit.create.execute(POST);
    const rejected = await kit.create.execute({ ...POST, orderId: 'order-2' });
    await kit.create.execute({ ...POST, orderId: 'order-3' });
    await kit.approve.execute(approved.story.id, ADMIN, '10.0.0.1');
    await kit.reject.execute(rejected.story.id, 'غير واضحة', ADMIN, '10.0.0.1');

    const page = await kit.listPublic.execute({ cursor: null, limit: 20 });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]).toMatchObject({
      story: { id: approved.story.id },
      mediaUrl: 'https://cdn.test/photo-1',
      vendor: { logoUrl: 'https://cdn.test/logo-1' },
    });
    expect(page.nextCursor).toBeNull();
  });
});
