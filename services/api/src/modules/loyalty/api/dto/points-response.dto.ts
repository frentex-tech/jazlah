import { ApiProperty } from '@nestjs/swagger';
import { LoyaltyTierResponseDto } from './loyalty-tier-response.dto';
import { PointsBonusActionResponseDto } from './points-bonus-action-response.dto';

/** The customer’s points and the rules that apply to them. */
export class PointsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1250,
    description:
      'The points balance; never below 0. Expired points are already out of it.',
  })
  balancePoints!: number;

  @ApiProperty({
    type: 'integer',
    example: 1250,
    description:
      'What the balance is worth at checkout now, in halalas (`balancePoints × halalasPerPoint`).',
  })
  balanceValueHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 300,
    description: 'Points that expire within the next 30 days; 0 for none.',
  })
  expiringPoints!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2027-01-15T21:00:00.000Z',
    description:
      'When the earliest of `expiringPoints` expire (UTC); null when `expiringPoints` is 0.',
  })
  expiringAt!: string | null;

  @ApiProperty({
    type: LoyaltyTierResponseDto,
    description: 'The tier and what the next one needs.',
  })
  tier!: LoyaltyTierResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description:
      'Points earned per riyal once an order is delivered or collected, on its subtotal after the coupon and points discounts, without the delivery fee: this × its halalas ÷ 100, rounded down once.',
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
      'The most of an order’s total that points may pay, in percent (1 to 100).',
  })
  maxRedeemPercent!: number;

  @ApiProperty({
    type: [PointsBonusActionResponseDto],
    description: 'The actions that earn bonus points (the rewards screen).',
  })
  bonusActions!: PointsBonusActionResponseDto[];
}
