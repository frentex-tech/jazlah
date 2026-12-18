import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** The whole set of loyalty rules; every field is required (a replace, not a patch). Applies to points earned and redeemed from now on. */
export class UpdateLoyaltySettingsDto {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100,
    example: 1,
    description: 'Points per whole riyal, 0 to 100; 0 stops earning on orders.',
  })
  @IsInt()
  @Min(0)
  @Max(100)
  pointsPerRiyal!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 1,
    description: 'Halalas one point is worth, 1 to 100.',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  halalasPerPoint!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 1_000_000,
    example: 500,
    description: 'The fewest points per redemption, 1 to 1000000.',
  })
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  minimumRedeemPoints!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 50,
    description:
      'The most of an order’s total points may pay, 1 to 100 percent.',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  maxRedeemPercent!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 30,
    maximum: 3650,
    example: 365,
    description:
      'Days points live, 30 to 3650. Points already added keep their date.',
  })
  @IsInt()
  @Min(30)
  @Max(3650)
  expiryDays!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100_000,
    example: 50,
    description: 'Bonus for a published story, 0 to 100000.',
  })
  @IsInt()
  @Min(0)
  @Max(100_000)
  storyPublishedPoints!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100_000,
    example: 20,
    description: 'Bonus for a rating, 0 to 100000.',
  })
  @IsInt()
  @Min(0)
  @Max(100_000)
  ratingPoints!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100_000,
    example: 100,
    description: 'Bonus for a referral, 0 to 100000.',
  })
  @IsInt()
  @Min(0)
  @Max(100_000)
  referralPoints!: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 100_000,
    example: 20,
    description:
      'Bonus for a paid Sahm Al-Khair contribution, 0 to 100000. Left out: unchanged.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000)
  charityContributionPoints?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 10_000_000,
    example: 5_000,
    description:
      'Points earned in the last 12 months that reach gold, 1 to 10000000. Left out: unchanged.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  goldTierPoints?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 2,
    maximum: 10_000_000,
    example: 15_000,
    description:
      'Points earned in the last 12 months that reach platinum, above gold (VALIDATION_FAILED `aboveGold` otherwise, also when only gold changes). Left out: unchanged.',
  })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(10_000_000)
  platinumTierPoints?: number;
}
