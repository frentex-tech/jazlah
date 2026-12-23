import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { ExpireOccasionQuotesUseCase } from './expire-occasion-quotes.use-case';

it('expires the quotes that ran out once, with one notification each, and leaves the rest', async () => {
  const kit = adminOccasionTestKit();
  const due = await kit.open(2);
  const later = await kit.open(2, {
    createdAt: new Date('2027-01-05T09:00:00.000Z'),
  });
  const waiting = await kit.open(8);
  const useCase = new ExpireOccasionQuotesUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.clock,
  );
  kit.clock.set(new Date('2027-01-06T09:00:00.000Z'));
  expect(await useCase.execute()).toBe(1);
  expect(await useCase.execute()).toBe(0);
  const statusOf = async (id: string) =>
    (await kit.requests.findForAdmin(id))?.status;
  expect(await statusOf(due.id)).toBe('expired');
  expect(await statusOf(later.id)).toBe('quoted');
  expect(await statusOf(waiting.id)).toBe('needs_quote');
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_expired', requestId: due.id },
  ]);
});
