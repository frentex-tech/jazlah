import { Module } from '@nestjs/common';
import { PaymentIntegrationModule } from '@integrations/payments';
import { PAYMENT_RECOVERY_REPOSITORY } from './domain/ports/payment-recovery-repository.port';
import { PAYMENT_REPOSITORY } from './domain/ports/payment-repository.port';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository';

/**
 * Payments (PAY-API-1): payment attempts through the payments port, provider webhooks, cash on delivery rules and the wallet tender. Paying is live: `POST /v1/customer/orders/:id/payments` is the checkout module's, the provider webhook and return controllers the orders module's.
 */
@Module({
  imports: [PaymentIntegrationModule],
  providers: [
    PrismaPaymentRepository,
    { provide: PAYMENT_REPOSITORY, useExisting: PrismaPaymentRepository },
    {
      provide: PAYMENT_RECOVERY_REPOSITORY,
      useExisting: PrismaPaymentRepository,
    },
  ],
  exports: [
    PAYMENT_REPOSITORY,
    PAYMENT_RECOVERY_REPOSITORY,
    PaymentIntegrationModule,
  ],
})
export class PaymentsModule {}
