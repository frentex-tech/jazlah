import { ListSellerApplicationsUseCase } from './list-seller-applications.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('lists applications with what may be done to each', async () => {
  const kit = moderationTestKit();
  kit.applications.add(
    'application-1',
    'buyer-1',
    new Date('2026-12-26T08:00:00.000Z'),
  );
  kit.applications.add(
    'application-2',
    'buyer-2',
    new Date('2026-12-26T09:00:00.000Z'),
  );
  await kit.applications.approve('application-1', {
    actorId: 'admin-1',
    at: kit.clock.now(),
  });
  const useCase = new ListSellerApplicationsUseCase(kit.applications);
  const page = await useCase.execute({}, { cursor: null, limit: 20 });
  expect(page.items.map((v) => [v.application.id, v.allowedActions])).toEqual([
    ['application-2', ['approve', 'reject']],
    ['application-1', []],
  ]);
  expect(
    (await useCase.execute({ status: 'approved' }, { cursor: null, limit: 20 }))
      .items,
  ).toHaveLength(1);
});
