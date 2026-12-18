import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

/** New tier thresholds; platinum above gold. */
export class UpdateLoyaltyTiersDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 10_000_000,
    example: 5_000,
    description:
      'Points earned in the last 12 months that reach gold, 1 to 10000000.',
  })
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  goldTierPoints!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 2,
    maximum: 10_000_000,
    example: 15_000,
    description:
      'Points earned in the last 12 months that reach platinum, above gold (VALIDATION_FAILED `aboveGold` otherwise), up to 10000000.',
  })
  @IsInt()
  @Min(2)
  @Max(10_000_000)
  platinumTierPoints!: number;
}
