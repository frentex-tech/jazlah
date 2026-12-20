import { AsyncLocalStorage } from 'node:async_hooks';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryWalletCustomers } from '../domain/fakes/in-memory-wallet-customers.fake';
import { InMemoryWalletRepository } from '../domain/fakes/in-memory-wallet.repository.fake';
import { AdjustWalletUseCase } from './adjust-wallet.use-case';
import { GetWalletUseCase } from './get-wallet.use-case';
import { ListWalletTransactionsUseCase } from './list-wallet-transactions.use-case';
import { RecordWalletMovementUseCase } from './record-wallet-movement.use-case';

/** The customer every wallet unit test knows. */
export const WALLET_CUSTOMER_ID = '11111111-1111-4111-8111-111111111111';

/**
 * Every wallet use case on the in-memory repository, customers and audit log, for the
 * unit tests (excluded from the build). The fake transaction runs one outermost
 * transaction at a time, as the wallet row lock makes them, joins an open one (as
 * `TransactionRunner` does), and puts the rows back when the work throws.
 */
export function buildWalletUseCases() {
  const wallets = new InMemoryWalletRepository();
  const customers = new InMemoryWalletCustomers();
  customers.ids.add(WALLET_CUSTOMER_ID);
  const audit = new InMemoryAuditLog();
  let queue: Promise<unknown> = Promise.resolve();
  const inside = new AsyncLocalStorage<true>();
  const transactions: Pick<TransactionRunner, 'run'> = {
    run<T>(work: () => Promise<T>): Promise<T> {
      if (inside.getStore() === true) {
        return work();
      }
      const turn = queue.then(async () => {
        const before = {
          wallets: wallets.wallets,
          entries: wallets.entries,
          audit: audit.rows,
        };
        try {
          return await inside.run(true, work);
        } catch (error) {
          wallets.wallets = before.wallets;
          wallets.entries = before.entries;
          audit.rows = before.audit;
          throw error;
        }
      });
      queue = turn.catch(() => undefined);
      return turn;
    },
  };
  const record = new RecordWalletMovementUseCase(wallets, transactions);
  return {
    wallets,
    customers,
    audit,
    get: new GetWalletUseCase(wallets, customers),
    list: new ListWalletTransactionsUseCase(wallets, customers),
    record,
    adjust: new AdjustWalletUseCase(customers, record, transactions, audit, {
      runOnce: (_operation, _key, work) => work(),
    }),
  };
}
