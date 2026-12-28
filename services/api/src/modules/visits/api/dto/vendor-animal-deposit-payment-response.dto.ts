import { OmitType } from '@nestjs/swagger';
import { PaymentResponseDto } from '@modules/payments';

/** A deposit payment attempt as the vendor sees it: the payment without `nextAction`. */
export class VendorAnimalDepositPaymentResponseDto extends OmitType(
  PaymentResponseDto,
  ['nextAction'] as const,
) {}
