import { CountSellerApplicationsUseCase } from './count-seller-applications.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('counts the applications per status, a status with none as 0', async () => {
  const kit = moderationTestKit();
  const useCase = new CountSellerApplicationsUseCase(kit.applications);
  expect(await useCase.execute()).toEqual({
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const at = new Date('2026-12-26T08:00:00.000Z');
  for (const id of ['application-1', 'application-2', 'application-3']) {
    kit.applications.add(id, `buyer-${id}`, at);
  }
  await kit.applications.approve('application-1', { actorId: 'admin-1', at });
  await kit.applications.reject('application-2', {
    reasonCode: 'incomplete_info',
    note: null,
    actorId: 'admin-1',
    at,
  });
  expect(await useCase.execute()).toEqual({
    pending: 1,
    approved: 1,
    rejected: 1,
  });
});
