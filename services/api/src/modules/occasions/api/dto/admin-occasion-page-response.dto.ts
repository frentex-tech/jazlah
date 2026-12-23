import { ApiProperty } from '@nestjs/swagger';
import { AdminOccasionSummaryResponseDto } from './admin-occasion-summary-response.dto';

/** One page of the admin occasions queue. */
export class AdminOccasionPageResponseDto {
  @ApiProperty({
    type: [AdminOccasionSummaryResponseDto],
    description: 'The requests on this page.',
  })
  items!: AdminOccasionSummaryResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJrIjoiMDAxIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
