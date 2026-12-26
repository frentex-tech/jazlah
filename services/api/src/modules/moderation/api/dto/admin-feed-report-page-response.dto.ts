import { ApiProperty } from '@nestjs/swagger';
import { AdminFeedReportResponseDto } from './admin-feed-report-response.dto';

/** One page of the admin reports queue. */
export class AdminFeedReportPageResponseDto {
  @ApiProperty({
    type: [AdminFeedReportResponseDto],
    description: 'The reports on this page.',
  })
  items!: AdminFeedReportResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJrIjoiMDAxIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
