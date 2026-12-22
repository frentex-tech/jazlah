import { Module } from '@nestjs/common';
import { PaymentIntegrationModule } from '@integrations/payments';
import { PAYMENT_REPOSITORY } from './domain/ports/payment-repository.port';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository';

/**
 * Payments (PAY-API-1): payment attempts through the payments port, provider webhooks, cash on delivery rules and the wallet tender. Paying is live: `POST /v1/customer/orders/:id/payments` is the checkout module's, the provider webhook and return controllers the orders module's.
 */
@Module({
  imports: [PaymentIntegrationModule],
  providers: [
    { provide: PAYMENT_REPOSITORY, useClass: PrismaPaymentRepository },
  ],
  exports: [PAYMENT_REPOSITORY, PaymentIntegrationModule],
})
export class PaymentsModule {}
