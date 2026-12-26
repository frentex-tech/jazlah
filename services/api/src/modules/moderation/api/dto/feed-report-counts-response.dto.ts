import { ApiProperty } from '@nestjs/swagger';
import { FeedReportTabCountsResponseDto } from './feed-report-tab-counts-response.dto';

/** Reports per target type and tab, whatever the filters (contract §5.4). */
export class FeedReportCountsResponseDto {
  @ApiProperty({
    type: FeedReportTabCountsResponseDto,
    description: 'Conversation reports.',
  })
  conversation!: FeedReportTabCountsResponseDto;

  @ApiProperty({
    type: FeedReportTabCountsResponseDto,
    description: 'Listing reports.',
  })
  listing!: FeedReportTabCountsResponseDto;

  @ApiProperty({
    type: FeedReportTabCountsResponseDto,
    description: 'Buy request reports.',
  })
  buy_request!: FeedReportTabCountsResponseDto;
}
