import { Global, Module } from '@nestjs/common';
import { AuditModule } from '@infra/audit/audit.module';
import { ORDER_WALLET, ORDER_WALLET_EVENTS } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { AdminWalletController } from './api/controllers/admin.controller';
import { CustomerWalletController } from './api/controllers/customer.controller';
import { AdjustWalletUseCase } from './application/adjust-wallet.use-case';
import { GetWalletUseCase } from './application/get-wallet.use-case';
import { ListWalletTransactionsUseCase } from './application/list-wallet-transactions.use-case';
import { RecordWalletMovementUseCase } from './application/record-wallet-movement.use-case';
import { WALLET_CUSTOMERS } from './domain/ports/wallet-customers.port';
import { WALLET_REPOSITORY } from './domain/ports/wallet.repository.port';
import { LedgerOrderWallet } from './infrastructure/ledger-order-wallet';
import { LedgerOrderWalletEvents } from './infrastructure/ledger-order-wallet-events';
import { PrismaWalletRepository } from './infrastructure/prisma-wallet.repository';
import { UsersWalletCustomers } from './infrastructure/users-wallet-customers';

/**
 * The customer wallet (WAL-API-1), four layers: the balance, its insert-only ledger and
 * admin credits and debits (audited), behind the `wallet` feature flag. Exports
 * `RecordWalletMovementUseCase` (checkout's wallet tender, refunds, admin cancellation)
 * and `GetWalletUseCase`. Global only to bind the orders module's `ORDER_WALLET` (paying an
 * order from the wallet) and `ORDER_WALLET_EVENTS` (its timeline) without a circular module import, as delivery binds its port.
 */
@Global()
@Module({
  imports: [AuditModule, SettingsModule, UsersModule],
  controllers: [CustomerWalletController, AdminWalletController],
  providers: [
    GetWalletUseCase,
    ListWalletTransactionsUseCase,
    RecordWalletMovementUseCase,
    AdjustWalletUseCase,
    { provide: WALLET_REPOSITORY, useClass: PrismaWalletRepository },
    { provide: WALLET_CUSTOMERS, useClass: UsersWalletCustomers },
    { provide: ORDER_WALLET, useClass: LedgerOrderWallet },
    { provide: ORDER_WALLET_EVENTS, useClass: LedgerOrderWalletEvents },
  ],
  exports: [
    RecordWalletMovementUseCase,
    GetWalletUseCase,
    ORDER_WALLET,
    ORDER_WALLET_EVENTS,
  ],
})
export class WalletModule {}
