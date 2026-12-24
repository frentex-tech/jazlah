import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { CountOccasionsUseCase } from './count-occasions.use-case';

it('counts every status', async () => {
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

it('counts the balances still due that were marked overdue', async () => {
  const kit = adminOccasionTestKit();
  const [a, b, c] = [await kit.open(2), await kit.open(2), await kit.open(2)];
  const at = new Date('2027-01-12T21:00:00.000Z');
  kit.requests.requests = kit.requests.requests.map((r) =>
    r.id === a.id
      ? { ...r, status: 'deposit_paid', balanceOverdueAt: at }
      : r.id === b.id
        ? { ...r, status: 'scheduled', balanceOverdueAt: at }
        : r.id === c.id
          ? { ...r, status: 'deposit_paid' }
          : r,
  );
  expect(
    (await new CountOccasionsUseCase(kit.requests).execute()).balanceOverdue,
  ).toBe(1);
});
