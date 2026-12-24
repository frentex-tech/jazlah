import { ApiProperty } from '@nestjs/swagger';
import { PaymentResponseDto } from '@modules/payments';
import { OccasionResponseDto } from './occasion-response.dto';

/** What paying a part answers: the request as it is now and the payment to complete. */
export class OccasionWithPaymentResponseDto {
  @ApiProperty({
    type: OccasionResponseDto,
    description:
      'The request after this call: the part `pending` while its payment runs. Re-read GET …/:id after the return.',
  })
  occasion!: OccasionResponseDto;

  @ApiProperty({
    type: PaymentResponseDto,
    description:
      'The payment attempt: open `nextAction.redirectUrl`, then watch for `nextAction.returnUrl`.',
  })
  payment!: PaymentResponseDto;
}
