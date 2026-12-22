import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FINANCE_AUDIT_ACTIONS } from '../domain/finance-audit-actions.constants';
import type { LedgerEntry } from '../domain/ledger-entry.type';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';

export interface CreateVendorLedgerAdjustmentRequest {
  vendorId: string;
  type: 'credit' | 'debit';
  amount: Money;
  reason: string;
  actorId: string;
  idempotencyKey: string;
}

/**
 * Posts an audited manual `adjustment` (credit or debit) to a vendor's ledger (#749).
 * Idempotent by `(vendorId, idempotencyKey)` with body hash check. Shown in the vendor
 * statement and automatically reflected in weekly payouts.
 */
@Injectable()
export class CreateVendorLedgerAdjustmentUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(FINANCE_VENDORS)
    private readonly vendors: Pick<FinanceVendors, 'byIds'>,
    @Inject(VENDOR_LEDGER)
    private readonly ledger: Pick<
      VendorLedgerRepository,
      'lockAccount' | 'append' | 'findByReference'
    >,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    request: CreateVendorLedgerAdjustmentRequest,
  ): Promise<LedgerEntry> {
    if (request.amount.halalas <= 0) {
      throw new RangeError('Adjustment amount must be positive');
    }
    const found = await this.vendors.byIds([request.vendorId]);
    if (!found.has(request.vendorId)) throw new AppError(ErrorCode.NOT_FOUND);

    const bodyHash = hashRequestBody({
      type: request.type,
      amountHalalas: request.amount.halalas,
      reason: request.reason,
    });

    const entryId = await this.transactions.run(async () => {
      const stored = await this.idempotency.runOnce(
        'vendor-ledger-adjustment',
        `${request.vendorId}:${request.idempotencyKey}`,
        async () => {
          const account = await this.ledger.lockAccount(request.vendorId);
          const net =
            request.type === 'credit'
              ? request.amount
              : Money.zero().subtract(request.amount);
          const balanceAfter = account.balance.add(net);
          const created = await this.ledger.append(
            account,
            {
              vendorId: request.vendorId,
              kind: 'adjustment',
              referenceType: 'adjustment',
              referenceId: request.idempotencyKey,
              orderId: null,
              orderNumber: null,
              reference: request.reason,
              sales: Money.zero(),
              commission: Money.zero(),
              net,
              commissionBasisPoints: null,
              createdById: request.actorId,
            },
            balanceAfter,
          );
          await this.audit.write({
            actorId: request.actorId,
            action: FINANCE_AUDIT_ACTIONS.ledgerAdjusted,
            entity: 'vendor',
            entityId: request.vendorId,
            metadata: {
              entryId: created.id,
              type: request.type,
              amountHalalas: request.amount.halalas,
              reason: request.reason,
            },
          });
          return { bodyHash, entryId: created.id };
        },
      );
      if (stored.bodyHash !== bodyHash) {
        throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
      }
      return stored.entryId;
    });

    const entry = await this.ledger.findByReference(
      'adjustment',
      request.idempotencyKey,
    );
    if (entry === null || entry.id !== entryId) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return entry;
  }
}
