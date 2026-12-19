import type { CancellationQuote } from '../domain/cancellation-quote.type';
import type { CancellationQuoteResponseDto } from './dto/cancellation-quote-response.dto';

export function toCancellationQuoteResponse(
  quote: CancellationQuote,
): CancellationQuoteResponseDto {
  return {
    itemsHalalas: quote.items.halalas,
    deliveryFeeHalalas: quote.deliveryFee.halalas,
    cancellationFeeHalalas: quote.fee.halalas,
    refundHalalas: quote.refund.halalas,
    originalAllowed: quote.originalAllowed,
    // shortcut: the card's last 4 digits are not stored with the payment; null until a payment task keeps them.
    cardLast4: null,
  };
}
