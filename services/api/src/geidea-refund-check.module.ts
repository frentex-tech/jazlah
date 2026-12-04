import { Module } from '@nestjs/common';
import { AppConfigModule } from '@config/app-config.module';
import { DatabaseModule } from '@infra/database/database.module';
import { PaymentsModule } from '@modules/payments';

/** What `pnpm payments:geidea-refund-check` needs: configuration, the database, payments. */
@Module({
  imports: [AppConfigModule, DatabaseModule, PaymentsModule],
})
export class GeideaRefundCheckModule {}
