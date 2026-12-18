import { ApiProperty } from '@nestjs/swagger';

/** The programme at a glance, for the admin «النقاط والمكافآت» screen. */
export class LoyaltySummaryResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1_250_000,
    description: 'Points added ever (earn, bonus, admin credit).',
  })
  issuedPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 400_000,
    description: 'Points redeemed ever, net of reversals.',
  })
  redeemedPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 50_000,
    description: 'Points expired ever.',
  })
  expiredPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 800_000,
    description: 'Points customers hold now.',
  })
  outstandingPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 800_000,
    description:
      'What the outstanding points are worth at today’s rate, in halalas (the platform’s liability).',
  })
  outstandingValueHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 3200,
    description: 'Customers holding at least one point.',
  })
  membersCount!: number;
}
