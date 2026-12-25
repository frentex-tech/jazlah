import type { DbContext } from '@infra/database/db-context';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { UsersService } from '@modules/users';
import { DevicesService } from './devices.service';

/** Device rows in memory, with the one query `pushTokensOf` makes. */
function devicesOf(rows: { userId: string; token: string }[]): DbContext {
  const device = {
    findMany: ({ where }: { where: { userId: string } }) =>
      Promise.resolve(
        rows
          .filter((row) => row.userId === where.userId)
          .map(({ token }) => ({ token })),
      ),
  };
  return { client: { device } } as unknown as DbContext;
}

describe('DevicesService.pushTokensOf', () => {
  const service = new DevicesService(
    devicesOf([
      { userId: 'user-1', token: 'token-a' },
      { userId: 'user-2', token: 'token-b' },
      { userId: 'user-1', token: 'token-c' },
    ]),
    {} as TransactionRunner,
    {} as UsersService,
  );

  it("returns every token of the user's devices and no one else's", async () => {
    expect(await service.pushTokensOf('user-1')).toEqual([
      'token-a',
      'token-c',
    ]);
  });

  it('returns an empty list for a user with no device', async () => {
    expect(await service.pushTokensOf('user-3')).toEqual([]);
  });
});
