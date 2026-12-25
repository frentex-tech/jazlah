import { ApiProperty } from '@nestjs/swagger';
import { REPORT_REASONS } from '../../domain/report-reasons.constants';
import { REPORT_STATUSES } from '../../domain/report-statuses.constants';
import { REPORT_TARGET_TYPES } from '../../domain/report-target-types.constants';
import type { ReportReason } from '../../domain/report-reason.type';
import type { ReportStatus } from '../../domain/report-status.type';
import type { ReportTargetType } from '../../domain/report-target-type.type';
import { ModerationUserResponseDto } from './moderation-user-response.dto';
import { ReportContextResponseDto } from './report-context-response.dto';
import { ReportedUserResponseDto } from './reported-user-response.dto';

/** A report in the admin queue (contract §5.4). */
export class AdminFeedReportResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
    description: 'The report (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 2041,
    description: 'The report number, shown as `#2041`.',
  })
  number!: number;

  @ApiProperty({
    enum: REPORT_STATUSES,
    enumName: 'FeedReportStatus',
    example: 'open',
    description:
      'Its status: `open` «جديد», `in_review` «قيد المعالجة», `actioned` and `dismissed` «مغلق».',
  })
  status!: ReportStatus;

  @ApiProperty({
    enum: REPORT_TARGET_TYPES,
    enumName: 'FeedReportTargetType',
    example: 'conversation',
    description: 'What was reported.',
  })
  targetType!: ReportTargetType;

  @ApiProperty({
    enum: REPORT_REASONS,
    enumName: 'FeedReportReason',
    example: 'fraud',
    description: 'Why.',
  })
  reason!: ReportReason;

  @ApiProperty({
    type: ModerationUserResponseDto,
    description: 'Who reported.',
  })
  reporter!: ModerationUserResponseDto;

  @ApiProperty({
    type: ReportedUserResponseDto,
    description: 'Who is reported.',
  })
  reportedUser!: ReportedUserResponseDto;

  @ApiProperty({
    type: ReportContextResponseDto,
    description: 'The post it is about.',
  })
  context!: ReportContextResponseDto;

  @ApiProperty({
    format: 'date-time',
    example: '2026-11-11T06:18:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
