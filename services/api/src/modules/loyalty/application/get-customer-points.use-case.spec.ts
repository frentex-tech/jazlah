import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryCustomerLookup } from '../domain/fakes/in-memory-customer-lookup.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { GetCustomerPointsUseCase } from './get-customer-points.use-case';

function useCase() {
  return new GetCustomerPointsUseCase(
    new InMemoryPointsLedger(),
    new InMemoryLoyaltySettings(),
    new InMemoryCustomerLookup(['u1']),
    new FixedClock(new Date('2026-12-18T10:00:00Z')),
  );
}

describe('GetCustomerPointsUseCase', () => {
  it('answers a known customer’s points', async () => {
    expect((await useCase().execute('u1')).balance.balancePoints).toBe(0);
  });

  it('refuses an unknown customer', async () => {
    await expect(useCase().execute('u2')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
