import { ApiProperty } from '@nestjs/swagger';
import { AdminRatingResponseDto } from './admin-rating-response.dto';

/** One page of ratings, newest first. */
export class AdminRatingPageResponseDto {
  @ApiProperty({
    type: [AdminRatingResponseDto],
    description: 'The items on this page.',
  })
  items!: AdminRatingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
