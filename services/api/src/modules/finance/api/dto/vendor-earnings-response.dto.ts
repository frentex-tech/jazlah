import { ApiProperty } from '@nestjs/swagger';
import { WEEKDAYS } from '../../domain/weekdays.constants';
import { EarningsTotalsResponseDto } from './earnings-totals-response.dto';
import { NextPayoutResponseDto } from './next-payout-response.dto';
import { PayoutAccountResponseDto } from './payout-account-response.dto';

/** The store's earnings screen: its balance, the range's totals against the days before, and the next payout. */
export class VendorEarningsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 486000,
    description:
      'What Jazlah owes the store now, in halalas (every ledger entry summed).',
  })
  balanceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 1200,
    description:
      'The store’s commission now, in basis points (1200 = 12%); an order keeps the rate it was placed with.',
  })
  commissionBasisPoints!: number;

  @ApiProperty({
    type: EarningsTotalsResponseDto,
    description: 'The range’s totals.',
  })
  current!: EarningsTotalsResponseDto;

  @ApiProperty({
    type: EarningsTotalsResponseDto,
    description:
      'The totals of as many days just before the range, for the trend.',
  })
  previous!: EarningsTotalsResponseDto;

  @ApiProperty({
    type: NextPayoutResponseDto,
    nullable: true,
    description: 'The next payout; null with nothing to pay.',
  })
  nextPayout!: NextPayoutResponseDto | null;

  @ApiProperty({
    type: PayoutAccountResponseDto,
    nullable: true,
    description: 'Where payouts go; null until the store gave bank details.',
  })
  payoutAccount!: PayoutAccountResponseDto | null;

  @ApiProperty({
    enum: WEEKDAYS,
    example: 'sunday',
    description: 'The day of the week payouts are made (an admin setting).',
  })
  payoutDay!: (typeof WEEKDAYS)[number];
}
