import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FINANCE_AUDIT_ACTIONS } from '../domain/finance-audit-actions.constants';
import { FINANCE_REFERENCE_TYPES } from '../domain/finance-reference-types.constants';
import type { PayoutTransfer } from '../domain/payout-transfer.type';
import {
  FINANCE_STAFF,
  type FinanceStaff,
} from '../domain/ports/finance-staff.port';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_PAYOUTS,
  type VendorPayoutsRepository,
} from '../domain/ports/vendor-payouts.repository.port';
import { CapUnpaidPayoutsUseCase } from './cap-unpaid-payouts.use-case';
import type { PayoutView } from './payout-view.type';
import { RecordLedgerEntryUseCase } from './record-ledger-entry.use-case';
import { viewPayouts } from './view-payouts';

/**
 * An admin records the bank transfer of a scheduled payout (FIN-API-2), once: the payout
 * becomes paid and its amount leaves the store's balance as a `payout` ledger entry, in
 * one transaction, audited. First the store's unpaid payouts are kept within its balance
 * (QA M-6), so a refund since the payout was made lowers what is paid. NOT_FOUND for an
 * unknown payout; PAYOUT_NOT_PAYABLE (`details.status`) for one paid or on hold, and
 * (`details.reason: 'balance'`) for one the balance no longer covers at all;
 * VALIDATION_FAILED for a transfer in the future.
 */
@Injectable()
export class MarkPayoutPaidUseCase {
  constructor(
    @Inject(VENDOR_PAYOUTS) private readonly payouts: VendorPayoutsRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(FINANCE_STAFF) private readonly staff: FinanceStaff,
    private readonly record: RecordLedgerEntryUseCase,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly cap: CapUnpaidPayoutsUseCase,
  ) {}

  async execute(id: string, transfer: PayoutTransfer): Promise<PayoutView> {
    if (transfer.paidAt > this.clock.now()) {
      const details: FieldError[] = [
        { field: 'paidAt', constraints: ['notInFuture'] },
      ];
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    }
    const paid = await this.transactions.run(async () => {
      const before = await this.payouts.find(id);
      if (before === null) throw new AppError(ErrorCode.NOT_FOUND);
      await this.cap.execute(before.vendorId, transfer.paidById);
      const payout = await this.payouts.markPaid(id, transfer);
      if (payout === null) {
        const found = await this.payouts.find(id);
        throw new AppError(ErrorCode.PAYOUT_NOT_PAYABLE, {
          details:
            found === null
              ? { status: before.status, reason: 'balance' }
              : { status: found.status },
        });
      }
      await this.record.execute({
        vendorId: payout.vendorId,
        kind: 'payout',
        referenceType: FINANCE_REFERENCE_TYPES.payout,
        referenceId: payout.id,
        orderId: null,
        orderNumber: null,
        reference: payout.number,
        sales: Money.zero(),
        commission: Money.zero(),
        net: Money.zero().subtract(payout.amount),
        commissionBasisPoints: null,
        createdById: transfer.paidById,
      });
      await this.audit.write({
        actorId: transfer.paidById,
        action: FINANCE_AUDIT_ACTIONS.payoutPaid,
        entity: 'vendor_payout',
        entityId: payout.id,
        entityLabel: payout.number,
        metadata: {
          vendorId: payout.vendorId,
          amountHalalas: payout.amount.halalas,
          transferRef: transfer.transferRef,
        },
      });
      return payout;
    });
    const [view] = await viewPayouts([paid], this.vendors, this.staff);
    if (view === undefined) throw new Error('viewPayouts dropped a payout');
    return view;
  }
}
