import { ApiProperty } from '@nestjs/swagger';
import { WEEKDAYS } from '../../domain/weekdays.constants';

/** The finance settings. */
export class FinanceSettingsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1200,
    description:
      'The commission proposed when approving a new store, in basis points (1200 = 12%); each store keeps its own rate, each order the rate it was placed with.',
  })
  defaultCommissionBasisPoints!: number;

  @ApiProperty({
    enum: WEEKDAYS,
    example: 'sunday',
    description: 'The Riyadh weekday stores are paid.',
  })
  payoutDay!: (typeof WEEKDAYS)[number];

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 10000,
    description:
      'Minimum balance in halalas to schedule a weekly payout (10000 = 100 SAR); balances below roll over to next week.',
  })
  minPayoutHalalas!: number;
}
