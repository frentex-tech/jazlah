import { ApiProperty } from '@nestjs/swagger';
import { PaymentResponseDto } from '@modules/payments';
import { CharityContributionResponseDto } from './charity-contribution-response.dto';

/** A contribution and its payment attempt: what buying shares answers. */
export class CharityContributionWithPaymentResponseDto {
  @ApiProperty({
    type: CharityContributionResponseDto,
    description:
      'The contribution as it is now: `pending_payment` online, `paid` from the wallet.',
  })
  contribution!: CharityContributionResponseDto;

  @ApiProperty({
    type: PaymentResponseDto,
    nullable: true,
    description:
      'The payment attempt: open `nextAction.redirectUrl`, then poll GET /v1/customer/charity/contributions/{id}. Null when nothing is paid online (wallet only).',
  })
  payment!: PaymentResponseDto | null;
}
