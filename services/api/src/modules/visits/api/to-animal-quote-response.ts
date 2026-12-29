import { toPaymentMethodListResponse } from '@modules/checkout';
import type { AnimalQuote } from '../application/animal-quote.type';
import type { AnimalQuoteResponseDto } from './dto/animal-quote-response.dto';

/** The animal order's price as the contract shows it (animals.md §4.3). */
export function toAnimalQuoteResponse(
  quote: AnimalQuote,
): AnimalQuoteResponseDto {
  const { pricing } = quote;
  return {
    agreedPriceHalalas: quote.agreedPrice.halalas,
    packagingHalalas: quote.packaging.halalas,
    deliveryFeeHalalas: pricing.deliveryFee.halalas,
    depositHalalas: pricing.deposit.halalas,
    visitFeeCreditHalalas: pricing.visitFeeCredit.halalas,
    totalHalalas: pricing.total.halalas,
    vatHalalas: pricing.vat.halalas,
    isAvailable: quote.isAvailable,
    reason: quote.reason,
    paymentMethods: toPaymentMethodListResponse(quote.paymentMethods),
  };
}
