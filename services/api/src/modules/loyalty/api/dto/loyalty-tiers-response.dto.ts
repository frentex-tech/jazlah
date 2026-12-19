import { ApiProperty } from '@nestjs/swagger';

/** The tier thresholds: points earned in the last 12 months (silver needs none). */
export class LoyaltyTiersResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 5_000,
    description: 'Points earned in the last 12 months that reach gold.',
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
