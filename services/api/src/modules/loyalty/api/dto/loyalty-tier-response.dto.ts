import { ApiProperty } from '@nestjs/swagger';
import { LOYALTY_TIERS } from '../../domain/loyalty-tiers.constants';

/** The customer's tier from the points earned in the last 12 months. */
export class LoyaltyTierResponseDto {
  @ApiProperty({
    enum: LOYALTY_TIERS,
    enumName: 'LoyaltyTier',
    example: 'gold',
    description:
      'The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).',
  })
  current!: (typeof LOYALTY_TIERS)[number];

  @ApiProperty({
    enum: LOYALTY_TIERS,
    enumName: 'LoyaltyTier',
    nullable: true,
    example: 'platinum',
    description: 'The tier above; null at `platinum`.',
  })
  nextTier!: (typeof LOYALTY_TIERS)[number] | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 3_200,
    description:
      'Points still to earn for `nextTier`, within the 12 months; null at `platinum`.',
  })
  pointsToNext!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 1_800,
    description:
      'Points earned in the last 12 months, which the tier is computed from, never below 0 (for the progress bar: `earnedPoints12m / nextThreshold`).',
  })
  earnedPoints12m!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 5_000,
    description:
      'The 12-month points `nextTier` starts at (the admin’s threshold); null at `platinum`.',
  })
  nextThreshold!: number | null;
}
