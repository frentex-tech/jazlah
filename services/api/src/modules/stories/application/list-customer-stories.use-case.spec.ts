import {
  buildStoriesUseCases,
  CUSTOMER,
  OTHER_CUSTOMER,
  POST,
} from './stories-use-cases.fake';

describe('ListCustomerStoriesUseCase', () => {
  it('lists only the customer’s own stories, newest first, in pages', async () => {
    const kit = buildStoriesUseCases();
    kit.orders.orders = [
      ...kit.orders.orders,
      { ...kit.orders.orders[0], id: 'order-2', number: 'JZ-261130-0002' },
    ];
    const first = await kit.create.execute(POST);
    const second = await kit.create.execute({ ...POST, orderId: 'order-2' });

    const page = await kit.listMine.execute(CUSTOMER, {
      cursor: null,
      limit: 1,
    });
    expect(page.items.map((view) => view.story.id)).toEqual([second.story.id]);
    expect(page.nextCursor).not.toBeNull();
    const next = await kit.listMine.execute(CUSTOMER, {
      cursor: page.nextCursor,
      limit: 1,
    });
    expect(next.items.map((view) => view.story.id)).toEqual([first.story.id]);
    expect(
      (await kit.listMine.execute(OTHER_CUSTOMER, { cursor: null, limit: 20 }))
        .items,
    ).toEqual([]);
  });
});
