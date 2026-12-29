import { Money } from '@common/money/money';
import type { Payment } from '@infra/database/generated/prisma/client';
import type { PaymentAttempt } from '../domain/payment-attempt.type';

export function toPaymentAttempt(row: Payment): PaymentAttempt {
  return {
    id: row.id,
    orderId: row.orderId,
    charityContributionId: row.charityContributionId,
    ...(row.reservedAnimalId === null
      ? {}
      : { reservedAnimalId: row.reservedAnimalId }),
    provider: row.provider,
    method: row.method,
    amount: Money.of(Number(row.amountHalalas)),
    status: row.status,
    providerRef: row.providerRef,
    ...(row.webLocale === 'ar' || row.webLocale === 'en'
      ? { webLocale: row.webLocale }
      : {}),
    ...(row.occasionPart === null ? {} : { occasionPart: row.occasionPart }),
    ...(row.visitBookingId === null
      ? {}
      : { visitBookingId: row.visitBookingId }),
    redirectUrl: row.redirectUrl,
    createdAt: row.createdAt,
  };
}
