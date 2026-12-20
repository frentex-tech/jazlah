import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { capPayouts } from '../domain/cap-payouts';
import { FINANCE_AUDIT_ACTIONS } from '../domain/finance-audit-actions.constants';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import {
  VENDOR_PAYOUTS,
  type VendorPayoutsRepository,
} from '../domain/ports/vendor-payouts.repository.port';

/**
 * Keeps a store's unpaid payouts within its balance (QA M-6): under the account lock, the
 * balance goes to the unpaid payouts oldest first; each one it no longer covers is
 * lowered to what is left, or removed when nothing is (a payout is above zero), audited
 * with the amount before and after. Call inside a transaction; `actorId` null for the job.
 */
@Injectable()
export class CapUnpaidPayoutsUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(VENDOR_PAYOUTS) private readonly payouts: VendorPayoutsRepository,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(vendorId: string, actorId: string | null): Promise<void> {
    const { balance } = await this.ledger.lockAccount(vendorId);
    const caps = capPayouts(await this.payouts.unpaid(vendorId), balance);
    for (const { payout, amount } of caps) {
      const changed =
        amount.halalas > 0
          ? await this.payouts.lowerAmount(payout.id, amount)
          : await this.payouts.removeUnpaid(payout.id);
      if (!changed) continue;
      await this.audit.write({
        actorId,
        action: FINANCE_AUDIT_ACTIONS.payoutCapped,
        entity: 'vendor_payout',
        entityId: payout.id,
        entityLabel: payout.number,
        before: { amountHalalas: String(payout.amount.halalas) },
        after: { amountHalalas: String(amount.halalas) },
        metadata: {
          vendorId,
          balanceHalalas: balance.halalas,
          removed: amount.halalas === 0,
        },
      });
    }
  }
}
