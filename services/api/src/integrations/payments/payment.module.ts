import { Module } from '@nestjs/common';
import type { GeideaConfig } from '@config/geidea-config.type';
import { geideaConfig } from '@config/geidea.config';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PAYMENT_PROVIDERS, type PaymentProvider } from './payment.port';
import { PaymentProviderService } from './payment.service';
import {
  FAKE_PAYMENT_SESSIONS,
  type FakePaymentSessions,
} from './payment.types';
import { GeideaPaymentProvider } from './providers/geidea.provider';
import { HostedFakePaymentProvider } from './providers/hosted-fake.provider';

/**
 * Geidea is registered whenever its credentials and the public origin are set, not only
 * while it is PAYMENT_PROVIDER: attempts it took still need status checks and refunds.
 */
function geideaProvider(
  geidea: GeideaConfig,
  payments: PaymentsConfig,
): GeideaPaymentProvider | null {
  const { publicKey, apiPassword, baseUrl, hppBaseUrl, sessionDiagnostics } =
    geidea;
  if (
    publicKey === undefined ||
    apiPassword === undefined ||
    payments.publicBaseUrl === undefined
  ) {
    return null;
  }
  return new GeideaPaymentProvider({
    publicKey,
    apiPassword,
    baseUrl,
    hppBaseUrl,
    sessionDiagnostics,
    callbackUrl: new URL('/v1/webhooks/payments/geidea', payments.publicBaseUrl)
      .href,
    ...(payments.webBaseUrl === undefined
      ? {}
      : {
          logoUrl: new URL('/images/logo-payment.png', payments.webBaseUrl)
            .href,
        }),
  });
}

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
      inject: [FAKE_PAYMENT_SESSIONS, geideaConfig.KEY, paymentsConfig.KEY],
      useFactory: (
        fake: (FakePaymentSessions & PaymentProvider) | null,
        geidea: GeideaConfig,
        payments: PaymentsConfig,
      ): readonly PaymentProvider[] => {
        const providers: (PaymentProvider | null)[] = [
          fake,
          geideaProvider(geidea, payments),
        ];
        return providers.filter(
          (provider): provider is PaymentProvider => provider !== null,
        );
      },
    },
    PaymentProviderService,
  ],
  exports: [PaymentProviderService, FAKE_PAYMENT_SESSIONS],
})
export class PaymentIntegrationModule {}
