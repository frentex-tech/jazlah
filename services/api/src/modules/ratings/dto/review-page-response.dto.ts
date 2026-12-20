import { ApiProperty } from '@nestjs/swagger';
import { RatingSummaryResponseDto } from './rating-summary-response.dto';
import { ReviewResponseDto } from './review-response.dto';

/** One page of a store's or product's reviews, newest first, with the average. */
export class ReviewPageResponseDto {
  @ApiProperty({
    type: RatingSummaryResponseDto,
    description:
      'The average and count over every rating, hidden ones included.',
  })
  summary!: RatingSummaryResponseDto;

  @ApiProperty({
    type: [ReviewResponseDto],
    description: 'The items on this page.',
  })
  items!: ReviewResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
