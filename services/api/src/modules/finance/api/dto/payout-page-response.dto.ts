import { ApiProperty } from '@nestjs/swagger';
import { PayoutResponseDto } from './payout-response.dto';

/** One page of payouts. */
export class PayoutPageResponseDto {
  @ApiProperty({
    type: [PayoutResponseDto],
    description: 'The payouts on this page.',
  })
  items!: PayoutResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
