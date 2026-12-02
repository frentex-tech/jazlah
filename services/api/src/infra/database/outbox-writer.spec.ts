import { OutboxWriter } from './outbox-writer';
import { DbContext } from './db-context';
import { runInTransaction } from './run-in-transaction';
import type { PrismaService } from './prisma.service';
import type { Prisma } from './generated/prisma/client';
function setup() {
  const committed: unknown[] = [];
  const root = { outboxEvent: { createMany: jest.fn() } };
  const prisma = {
    trackedClient: {
      ...root,
      $transaction: async (
        work: (tx: Prisma.TransactionClient) => Promise<unknown>,
      ) => {
        const staged: unknown[] = [];
        const tx = {
          outboxEvent: {
            createMany: (input: unknown) => {
              staged.push(input);
              return Promise.resolve({ count: 1 });
            },
          },
        } as unknown as Prisma.TransactionClient;
        const result = await work(tx);
        committed.push(...staged);
        return result;
      },
    },
  } as unknown as PrismaService;
  return {
    committed,
    root,
    prisma,
    writer: new OutboxWriter(new DbContext(prisma)),
  };
}
it('rejects publication outside a business transaction', async () => {
  const kit = setup();
  await expect(kit.writer.write('source', 'topic', {})).rejects.toThrow();
  expect(kit.root.outboxEvent.createMany).not.toHaveBeenCalled();
});
it('uses the ambient transaction client and commits with it', async () => {
  const kit = setup();
  await runInTransaction(kit.prisma, () =>
    kit.writer.write('history-id', 'topic', { kind: 'confirmed' }),
  );
  expect(kit.committed).toHaveLength(1);
  expect(kit.root.outboxEvent.createMany).not.toHaveBeenCalled();
});
it('rolls the outbox write back when the business transaction fails', async () => {
  const kit = setup();
  await expect(
    runInTransaction(kit.prisma, async () => {
      await kit.writer.write('source', 'topic', {});
      throw new Error('business rollback');
    }),
  ).rejects.toThrow('business rollback');
  expect(kit.committed).toHaveLength(0);
});
