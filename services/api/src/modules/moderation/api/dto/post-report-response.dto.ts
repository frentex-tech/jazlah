import { ApiProperty } from '@nestjs/swagger';
import { REPORT_REASONS } from '../../domain/report-reasons.constants';
import { REPORT_STATUSES } from '../../domain/report-statuses.constants';
import { REPORT_TARGET_TYPES } from '../../domain/report-target-types.constants';
import type { ReportReason } from '../../domain/report-reason.type';
import type { ReportStatus } from '../../domain/report-status.type';
import type { ReportTargetType } from '../../domain/report-target-type.type';

/** A report in a listing's or buy request's admin detail (contract §5.3 `reports`). */
export class PostReportResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
    description: 'The report (UUID); open it with the report detail.',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 2041,
    description: 'The report number, shown as `#2041`.',
  })
  number!: number;

  @ApiProperty({
    enum: REPORT_TARGET_TYPES,
    enumName: 'FeedReportTargetType',
    example: 'listing',
    description:
      'What was reported: the post itself, or a conversation about it.',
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
    enum: REPORT_STATUSES,
    enumName: 'FeedReportStatus',
    example: 'actioned',
    description: 'Its status now.',
  })
  status!: ReportStatus;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-27T06:18:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
