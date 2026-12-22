import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { WEEKDAYS } from '../../domain/weekdays.constants';

/** The whole set of finance settings (a replace, not a patch). */
export class UpdateFinanceSettingsDto {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 10_000,
    example: 1200,
    description:
      'The commission proposed for new stores, in basis points, 0 to 10000; stores already approved keep theirs.',
  })
  @IsInt()
  @Min(0)
  @Max(10_000)
  defaultCommissionBasisPoints!: number;

  @ApiProperty({
    enum: WEEKDAYS,
    example: 'sunday',
    description: 'The Riyadh weekday stores are paid.',
  })
  @IsIn(WEEKDAYS)
  payoutDay!: (typeof WEEKDAYS)[number];

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    example: 10000,
    description:
      'Minimum balance in halalas to schedule a weekly payout (default 10000 = 100 SAR); balances below roll over.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  minPayoutHalalas?: number;
}
