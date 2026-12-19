import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { LockedWallet } from '../domain/locked-wallet.type';
import type { WalletEntry } from '../domain/wallet-entry.type';
import type { WalletMovement } from '../domain/wallet-movement.type';
import type { WalletRepository } from '../domain/ports/wallet.repository.port';
import { toWalletEntry } from './wallet-entry.mapper';

/**
 * `WalletRepository` on tables `wallets` and `wallet_transactions`. A wallet is made by
 * `INSERT … ON CONFLICT DO NOTHING` then locked, so two first movements at once make one
 * wallet and queue on its row. The check constraints (balance never below 0, no zero
 * entry) back up what the domain already refuses.
 */
@Injectable()
export class PrismaWalletRepository implements WalletRepository {
  constructor(private readonly db: DbContext) {}

  async balanceOf(userId: string): Promise<Money> {
    const row = await this.query(() =>
      this.db.client.wallet.findUnique({
        where: { userId },
        select: { balanceHalalas: true },
      }),
    );
    return Money.of(row?.balanceHalalas ?? 0);
  }

  async lockForWrite(userId: string): Promise<LockedWallet> {
    const row = await this.query(async () => {
      await this.db.client.wallet.createMany({
        data: { userId },
        skipDuplicates: true,
      });
      await this.db.client.$queryRaw`
        SELECT "id" FROM "wallets" WHERE "user_id" = ${userId}::uuid FOR UPDATE`;
      return this.db.client.wallet.findUnique({
        where: { userId },
        select: { id: true, balanceHalalas: true },
      });
    });
    if (row === null) {
      // The insert above made it, and wallets are never deleted.
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('The wallet vanished under its lock'),
      });
    }
    return { id: row.id, balance: Money.of(row.balanceHalalas) };
  }

  async findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<WalletEntry | null> {
    const row = await this.query(() =>
      this.db.client.walletTransaction.findUnique({
        where: { referenceType_referenceId: { referenceType, referenceId } },
      }),
    );
    return row === null ? null : toWalletEntry(row);
  }

  async append(
    wallet: LockedWallet,
    movement: WalletMovement,
    balanceAfter: Money,
  ): Promise<WalletEntry> {
    return this.query(async () => {
      const row = await this.db.client.walletTransaction.create({
        data: {
          walletId: wallet.id,
          kind: movement.kind,
          amountHalalas: movement.amount.halalas,
          balanceAfterHalalas: balanceAfter.halalas,
          referenceType: movement.referenceType,
          referenceId: movement.referenceId,
          orderId: movement.orderId,
          actorId: movement.actorId,
          note: movement.note,
        },
      });
      await this.db.client.wallet.update({
        where: { id: wallet.id },
        data: { balanceHalalas: balanceAfter.halalas },
      });
      return toWalletEntry(row);
    });
  }

  async list(userId: string, page: PageRequest): Promise<Page<WalletEntry>> {
    const rows = await this.query(() =>
      this.db.client.walletTransaction.findMany({
        where: { ...keysetAfter(page.cursor), wallet: { userId } },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toWalletEntry),
      nextCursor: found.nextCursor,
    };
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
