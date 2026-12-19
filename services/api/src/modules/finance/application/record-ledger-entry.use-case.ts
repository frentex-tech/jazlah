import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { NewLedgerEntry } from '../domain/new-ledger-entry.type';
import type { RecordedEntry } from '../domain/recorded-entry.type';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';

/**
 * Records one entry in a store's ledger, once per cause. Under the account's row lock: a
 * cause already recorded answers its first entry (`applied` false) and moves nothing;
 * otherwise the entry is added and the balance moved by its net. Joins the caller's
 * transaction. A zero net is a programming error (RangeError).
 */
@Injectable()
export class RecordLedgerEntryUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  execute(entry: NewLedgerEntry): Promise<RecordedEntry> {
    if (entry.net.halalas === 0) {
      throw new RangeError('A ledger entry moves money');
    }
    return this.transactions.run(async () => {
      const account = await this.ledger.lockAccount(entry.vendorId);
      const first = await this.ledger.findByReference(
        entry.referenceType,
        entry.referenceId,
      );
      if (first !== null) {
        return { entry: first, applied: false };
      }
      const recorded = await this.ledger.append(
        account,
        entry,
        account.balance.add(entry.net),
      );
      return { entry: recorded, applied: true };
    });
  }
}
