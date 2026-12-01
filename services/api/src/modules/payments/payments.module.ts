import { Module } from '@nestjs/common';
import { PaymentIntegrationModule } from '@integrations/payments';
import { PAYMENT_REPOSITORY } from './domain/ports/payment-repository.port';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository';

/**
 * Payments (PAY-API-1): payment attempts through the payments port, provider webhooks, cash on delivery rules and the wallet tender. Until its tasks land, the controllers carry the contract and answer NOT_IMPLEMENTED.
 */
@Module({
  imports: [PaymentIntegrationModule],
  providers: [
    { provide: PAYMENT_REPOSITORY, useClass: PrismaPaymentRepository },
  ],
  exports: [PAYMENT_REPOSITORY, PaymentIntegrationModule],
})
export class PaymentsModule {}
