import { ApiProperty } from '@nestjs/swagger';

/** The average and count of a store's or product's ratings. Hidden ratings still count. */
export class RatingSummaryResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4.6,
    description:
      'The average stars, one decimal; null before the first rating.',
  })
  ratingAvg!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 128,
    description: 'How many ratings.',
  })
  ratingCount!: number;
}
