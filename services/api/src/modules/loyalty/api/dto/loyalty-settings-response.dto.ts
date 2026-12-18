import { ApiProperty } from '@nestjs/swagger';

/** The loyalty rules the admin sets (FR-ADM-13). */
export class LoyaltySettingsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Points earned per whole riyal of a delivered order’s total.',
  })
  pointsPerRiyal!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'What one point is worth at checkout, in halalas.',
  })
  halalasPerPoint!: number;

  @ApiProperty({
    type: 'integer',
    example: 500,
    description: 'The fewest points one order may redeem.',
  })
  minimumRedeemPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 50,
    description:
      'The most of an order’s total that points may pay, in percent.',
  })
  maxRedeemPercent!: number;

  @ApiProperty({
    type: 'integer',
    example: 365,
    description: 'How many days points live after they are added.',
  })
  expiryDays!: number;

  @ApiProperty({
    type: 'integer',
    example: 50,
    description: 'Bonus points for a published pickup story; 0 turns it off.',
  })
  storyPublishedPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Bonus points for rating a delivered order; 0 turns it off.',
  })
  ratingPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 100,
    description:
      'Bonus points to the inviter when a referred friend’s first order is delivered; 0 turns it off.',
  })
  referralPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description:
      'Bonus points for each paid Sahm Al-Khair contribution; 0 turns it off.',
  })
  charityContributionPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 5_000,
    description:
      'Points earned in the last 12 months that reach gold (silver needs none).',
  })
  goldTierPoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 15_000,
    description:
      'Points earned in the last 12 months that reach platinum; above `goldTierPoints`.',
  })
  platinumTierPoints!: number;
}
