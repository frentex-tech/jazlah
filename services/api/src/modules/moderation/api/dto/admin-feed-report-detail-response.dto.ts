import { ApiProperty, OmitType } from '@nestjs/swagger';
import { REPORT_ACTIONS } from '../../domain/report-actions.constants';
import type { ReportAction } from '../../domain/report-action.type';
import { AdminFeedReportResponseDto } from './admin-feed-report-response.dto';
import { ReportActionEntryResponseDto } from './report-action-entry-response.dto';
import { ReportContextDetailResponseDto } from './report-context-detail-response.dto';

/** A report's admin detail (contract §5.4, «تفاصيل البلاغ»); every report action answers it. */
export class AdminFeedReportDetailResponseDto extends OmitType(
  AdminFeedReportResponseDto,
  ['context'] as const,
) {
  @ApiProperty({
    format: 'uuid',
    example: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
    description: 'The listing, buy request or conversation reported (UUID).',
  })
  targetId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The reporter’s note; null when none.',
  })
  note!: string | null;

  @ApiProperty({
    type: ReportContextDetailResponseDto,
    description: 'The post it is about, with its status now.',
  })
  context!: ReportContextDetailResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description:
      'Reports against the same reported user made before this one, any status («بلاغات سابقة»).',
  })
  previousReports!: number;

  @ApiProperty({
    type: [ReportActionEntryResponseDto],
    description: 'The steps taken on it, oldest first.',
  })
  actions!: ReportActionEntryResponseDto[];

  @ApiProperty({
    enum: REPORT_ACTIONS,
    enumName: 'FeedReportAction',
    isArray: true,
    example: ['remove_content', 'ban', 'close'],
    description:
      'The actions valid now; an open report always has `dismiss` or `close`, a closed one none.',
  })
  allowedActions!: ReportAction[];

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'When it was closed (UTC); null while open or in review.',
  })
  closedAt!: string | null;
}
