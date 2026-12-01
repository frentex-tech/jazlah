import { Module } from '@nestjs/common';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PAYMENT_PROVIDERS, type PaymentProvider } from './payment.port';
import { PaymentProviderService } from './payment.service';
import {
  FAKE_PAYMENT_SESSIONS,
  type FakePaymentSessions,
} from './payment.types';
import { HostedFakePaymentProvider } from './providers/hosted-fake.provider';

@Module({
  providers: [
    {
      provide: FAKE_PAYMENT_SESSIONS,
      inject: [paymentsConfig.KEY],
      useFactory: (config: PaymentsConfig): HostedFakePaymentProvider | null =>
        config.deploymentEnv === 'production'
          ? null
          : new HostedFakePaymentProvider(),
    },
    {
      provide: PAYMENT_PROVIDERS,
      inject: [FAKE_PAYMENT_SESSIONS],
      useFactory: (
        fake: (FakePaymentSessions & PaymentProvider) | null,
      ): readonly PaymentProvider[] => (fake === null ? [] : [fake]),
    },
    PaymentProviderService,
  ],
  exports: [PaymentProviderService, FAKE_PAYMENT_SESSIONS],
})
export class PaymentIntegrationModule {}
