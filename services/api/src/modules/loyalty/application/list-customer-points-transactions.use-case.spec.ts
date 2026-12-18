import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryCustomerLookup } from '../domain/fakes/in-memory-customer-lookup.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { ListCustomerPointsTransactionsUseCase } from './list-customer-points-transactions.use-case';

const PAGE = { cursor: null, limit: 20 };

describe('ListCustomerPointsTransactionsUseCase', () => {
  const useCase = new ListCustomerPointsTransactionsUseCase(
    new InMemoryPointsLedger(),
    new InMemoryCustomerLookup(['u1']),
  );

  it('lists a known customer’s entries', async () => {
    expect((await useCase.execute('u1', PAGE)).items).toEqual([]);
  });

  it('refuses an unknown customer', async () => {
    await expect(useCase.execute('u2', PAGE)).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
