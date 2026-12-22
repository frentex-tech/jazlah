import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CustomersModule } from '@modules/customers';
import { LoyaltyModule } from '@modules/loyalty';
import { MediaModule } from '@modules/media';
import { CHARITY_PAYMENT_STATUS, PaymentsModule } from '@modules/payments';
import { SettingsModule } from '@modules/settings';
import { AdminCharityController } from './api/controllers/admin.controller';
import { CharityWebPaymentReturnController } from './api/controllers/charity-web-payment-return.controller';
import { CustomerCharityController } from './api/controllers/customer.controller';
import { PublicCharityController } from './api/controllers/public.controller';
import { ApplyCharityPaymentStatusUseCase } from './application/apply-charity-payment-status.use-case';
import { CreateCharityContributionUseCase } from './application/create-charity-contribution.use-case';
import { CreateCharitySacrificeUseCase } from './application/create-charity-sacrifice.use-case';
import { ExecuteCharitySacrificeUseCase } from './application/execute-charity-sacrifice.use-case';
import { ExpireCharityHoldsUseCase } from './application/expire-charity-holds.use-case';
import { GetCharityReportUseCase } from './application/get-charity-report.use-case';
import { GetCharitySacrificeUseCase } from './application/get-charity-sacrifice.use-case';
import { GetCharitySettingsUseCase } from './application/get-charity-settings.use-case';
import { GetCharityStatsUseCase } from './application/get-charity-stats.use-case';
import { GetMyCharityContributionUseCase } from './application/get-my-charity-contribution.use-case';
import { ListCharitySacrificesUseCase } from './application/list-charity-sacrifices.use-case';
import { ListMyCharityContributionsUseCase } from './application/list-my-charity-contributions.use-case';
import { ListSacrificeContributionsUseCase } from './application/list-sacrifice-contributions.use-case';
import { OpenCharityPaymentSessionUseCase } from './application/open-charity-payment-session.use-case';
import { UpdateCharitySettingsUseCase } from './application/update-charity-settings.use-case';
import { CharityMaintenanceProcessor } from './charity-maintenance.processor';
import { CharityScheduler } from './charity.scheduler';
import { CHARITY_BONUS_POINTS } from './domain/ports/charity-bonus-points.port';
import { CHARITY_CONTRIBUTIONS } from './domain/ports/charity-contribution.repository.port';
import { CHARITY_CUSTOMER_NAMES } from './domain/ports/charity-customer-names.port';
import { CHARITY_PROOF_FILES } from './domain/ports/charity-proof-files.port';
import { CHARITY_REPORTS } from './domain/ports/charity-report.port';
import { CHARITY_SACRIFICES } from './domain/ports/charity-sacrifice.repository.port';
import { CHARITY_SETTINGS } from './domain/ports/charity-settings.repository.port';
import { CHARITY_WALLET } from './domain/ports/charity-wallet.port';
import { CustomerProfilesCharityNames } from './infrastructure/customer-profiles-charity-names';
import { LedgerCharityWallet } from './infrastructure/ledger-charity-wallet';
import { LoyaltyCharityBonusPoints } from './infrastructure/loyalty-charity-bonus-points';
import { MediaServiceCharityProofFiles } from './infrastructure/media-service-charity-proof-files';
import { PrismaCharityContributionRepository } from './infrastructure/prisma-charity-contribution.repository';
import { PrismaCharityReports } from './infrastructure/prisma-charity-reports';
import { PrismaCharitySacrificeRepository } from './infrastructure/prisma-charity-sacrifice.repository';
import { PrismaCharitySettingsRepository } from './infrastructure/prisma-charity-settings.repository';

/**
 * Sahm Al-Khair (CHR-API-1): charity sacrifices run by Jazlah, split into shares that customers buy with an intention and pay online or from the wallet (`wallet` flag; the wallet module is global); batches fill and the next opens from the settings. Behind the `charity` feature flag. An admin executes a full batch with proof, which notifies its contributors through the notifications outbox. Global so the payments webhook (orders) reaches `CHARITY_PAYMENT_STATUS` without importing this module (a file cycle through settings and customers).
 */
@Global()
@Module({
  imports: [
    AuditModule,
    PaymentsModule,
    SettingsModule,
    CustomersModule,
    LoyaltyModule,
    MediaModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.charityMaintenance }),
  ],
  controllers: [
    PublicCharityController,
    CustomerCharityController,
    AdminCharityController,
    CharityWebPaymentReturnController,
  ],
  providers: [
    ApplyCharityPaymentStatusUseCase,
    CreateCharityContributionUseCase,
    CreateCharitySacrificeUseCase,
    ExecuteCharitySacrificeUseCase,
    ExpireCharityHoldsUseCase,
    GetCharityReportUseCase,
    GetCharitySacrificeUseCase,
    GetCharitySettingsUseCase,
    GetCharityStatsUseCase,
    GetMyCharityContributionUseCase,
    ListCharitySacrificesUseCase,
    ListMyCharityContributionsUseCase,
    ListSacrificeContributionsUseCase,
    OpenCharityPaymentSessionUseCase,
    UpdateCharitySettingsUseCase,
    { provide: CHARITY_SACRIFICES, useClass: PrismaCharitySacrificeRepository },
    {
      provide: CHARITY_CONTRIBUTIONS,
      useClass: PrismaCharityContributionRepository,
    },
    { provide: CHARITY_SETTINGS, useClass: PrismaCharitySettingsRepository },
    { provide: CHARITY_REPORTS, useClass: PrismaCharityReports },
    { provide: CHARITY_CUSTOMER_NAMES, useClass: CustomerProfilesCharityNames },
    { provide: CHARITY_BONUS_POINTS, useClass: LoyaltyCharityBonusPoints },
    { provide: CHARITY_WALLET, useClass: LedgerCharityWallet },
    { provide: CHARITY_PROOF_FILES, useClass: MediaServiceCharityProofFiles },
    {
      provide: CHARITY_PAYMENT_STATUS,
      useExisting: ApplyCharityPaymentStatusUseCase,
    },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(CharityMaintenanceProcessor, CharityScheduler),
  ],
  exports: [CHARITY_PAYMENT_STATUS],
})
export class CharityModule {}
