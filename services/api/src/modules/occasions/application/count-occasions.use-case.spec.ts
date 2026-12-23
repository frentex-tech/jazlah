import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { CountOccasionsUseCase } from './count-occasions.use-case';

it('counts every status and no overdue balance before #122', async () => {
  const kit = adminOccasionTestKit();
  await kit.open(2);
  await kit.open(8);
  await kit.open(9);
  expect(await new CountOccasionsUseCase(kit.requests).execute()).toEqual({
    needs_quote: 2,
    quoted: 1,
    accepted: 0,
    deposit_paid: 0,
    scheduled: 0,
    fulfilled: 0,
    cancelled: 0,
    expired: 0,
    balanceOverdue: 0,
  });
});
