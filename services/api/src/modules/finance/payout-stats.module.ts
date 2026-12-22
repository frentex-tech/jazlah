import { Module } from '@nestjs/common';
import { CountPayoutsAwaitingApprovalUseCase } from './application/count-payouts-awaiting-approval.use-case';
import { VENDOR_PAYOUTS } from './domain/ports/vendor-payouts.repository.port';
import { PrismaVendorPayoutsRepository } from './infrastructure/prisma-vendor-payouts.repository';

/**
 * The payouts count for the dashboard home (#789), apart from FinanceModule as OrderStatsModule
 * beside OrdersModule: importing FinanceModule would scan its routes earlier and reorder the API
 * document. It needs nothing but the database.
 */
@Module({
  providers: [
    CountPayoutsAwaitingApprovalUseCase,
    { provide: VENDOR_PAYOUTS, useClass: PrismaVendorPayoutsRepository },
  ],
  exports: [CountPayoutsAwaitingApprovalUseCase],
})
export class PayoutStatsModule {}
