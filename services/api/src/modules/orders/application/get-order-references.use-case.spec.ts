import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { GetOrderReferencesUseCase } from './get-order-references.use-case';

describe('GetOrderReferencesUseCase', () => {
  it('names each known order once, by id, and leaves unknown ids out', async () => {
    const stats = new InMemoryOrderStatsRepository();
    stats.references = [
      { id: 'a', number: 'JZ-261218-0001', totalHalalas: 12_345 },
    ];
    const found = await new GetOrderReferencesUseCase(stats).execute([
      'a',
      'a',
      'missing',
    ]);
    expect([...found.entries()]).toEqual([
      ['a', { id: 'a', number: 'JZ-261218-0001', totalHalalas: 12_345 }],
    ]);
    expect(stats.askedReferences).toEqual([['a', 'missing']]);
  });

  it('asks nothing for no ids', async () => {
    const stats = new InMemoryOrderStatsRepository();
    await expect(
      new GetOrderReferencesUseCase(stats).execute([]),
    ).resolves.toEqual(new Map());
    expect(stats.askedReferences).toEqual([]);
  });
});
