import type { DbContext } from './db-context';
import { IdempotencyRunner } from './idempotency-runner';

function runner(row: { outcome: unknown } | null) {
  const findUnique = jest.fn().mockResolvedValue(row);
  const db = {
    client: { idempotencyKey: { findUnique } },
  } as unknown as DbContext;
  return { idempotency: new IdempotencyRunner(db), findUnique };
}

describe('IdempotencyRunner.stored (OCC-50)', () => {
  it('answers null for a key no run committed', async () => {
    const { idempotency, findUnique } = runner(null);
    await expect(idempotency.stored('op', 'k', 'f')).resolves.toBeNull();
    expect(findUnique).toHaveBeenCalledWith({
      where: { operation_key: { operation: 'op', key: 'k' } },
      select: { outcome: true },
    });
  });

  it('answers the stored value for the same fingerprint, or a key stored without one', async () => {
    const value = { paymentId: 'p-1' };
    await expect(
      runner({ outcome: { value, fingerprint: 'f' } }).idempotency.stored(
        'op',
        'k',
        'f',
      ),
    ).resolves.toEqual(value);
    await expect(
      runner({ outcome: { value } }).idempotency.stored('op', 'k', 'f'),
    ).resolves.toEqual(value);
  });

  it('refuses another fingerprint with IDEMPOTENCY_KEY_REUSED', async () => {
    await expect(
      runner({
        outcome: { value: { paymentId: 'p-1' }, fingerprint: 'f' },
      }).idempotency.stored('op', 'k', 'other'),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });
});
