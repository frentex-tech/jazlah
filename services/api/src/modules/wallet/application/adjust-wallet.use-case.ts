import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { WALLET_AUDIT } from '../domain/wallet-audit-actions.constants';
import type { WalletAdjustment } from '../domain/wallet-adjustment.type';
import { WALLET_REFERENCE_TYPES } from '../domain/wallet-reference-types.constants';
import {
  WALLET_CUSTOMERS,
  type WalletCustomers,
} from '../domain/ports/wallet-customers.port';
import { RecordWalletMovementUseCase } from './record-wallet-movement.use-case';

/**
 * An admin credits or debits a customer's wallet (POST admin/customers/:id/wallet/adjustments),
 * with the reason in the ledger and the audit log, in one transaction. Keyed by the admin
 * and their `Idempotency-Key`: a retry answers the balance after the first and moves and
 * audits nothing; the same key with another body is IDEMPOTENCY_KEY_REUSED. NOT_FOUND for an unknown or deleted account,
 * or one with staff, vendor or kitchen access (not a customer's); WALLET_INSUFFICIENT for a debit beyond the balance.
 * Returns the balance after it.
 */
@Injectable()
export class AdjustWalletUseCase {
  constructor(
    @Inject(WALLET_CUSTOMERS) private readonly customers: WalletCustomers,
    @Inject(RecordWalletMovementUseCase)
    private readonly record: Pick<RecordWalletMovementUseCase, 'execute'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
  ) {}

  async execute(
    adjustment: WalletAdjustment,
    actorId: string,
    idempotencyKey: string,
  ): Promise<Money> {
    // Only a customer's wallet is adjusted: never an admin's own, or any staff's.
    if (!(await this.customers.isCustomer(adjustment.customerId))) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const fingerprint = hashRequestBody({
      customerId: adjustment.customerId,
      type: adjustment.type,
      amountHalalas: adjustment.amount.halalas,
      reason: adjustment.reason,
    });
    const balanceHalalas = await this.transactions.run(() =>
      this.idempotency.runOnce(
        'wallet-adjustment',
        `${actorId}:${idempotencyKey}`,
        async () =>
          (await this.move(adjustment, actorId, idempotencyKey)).halalas,
        fingerprint,
      ),
    );
    return Money.of(balanceHalalas);
  }

  private async move(
    adjustment: WalletAdjustment,
    actorId: string,
    idempotencyKey: string,
  ): Promise<Money> {
    const credit = adjustment.type === 'credit';
    const { entry, applied } = await this.record.execute({
      userId: adjustment.customerId,
      kind: credit ? 'admin_credit' : 'admin_debit',
      amount: credit
        ? adjustment.amount
        : Money.zero().subtract(adjustment.amount),
      referenceType: WALLET_REFERENCE_TYPES.adminAdjustment,
      referenceId: `${actorId}:${idempotencyKey}`,
      orderId: null,
      actorId,
      note: adjustment.reason,
    });
    if (applied) {
      await this.audit.write({
        actorId,
        ...WALLET_AUDIT.adjusted,
        entityId: adjustment.customerId,
        metadata: {
          type: adjustment.type,
          amountHalalas: adjustment.amount.halalas,
          reason: adjustment.reason,
          transactionId: entry.id,
        },
      });
    }
    return entry.balanceAfter;
  }
}
