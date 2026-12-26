import { ApiProperty } from '@nestjs/swagger';
import { REPORT_REASONS } from '../../domain/report-reasons.constants';
import { REPORT_STATUSES } from '../../domain/report-statuses.constants';
import { REPORT_TARGET_TYPES } from '../../domain/report-target-types.constants';
import type { ReportReason } from '../../domain/report-reason.type';
import type { ReportStatus } from '../../domain/report-status.type';
import type { ReportTargetType } from '../../domain/report-target-type.type';

/** The reporter's view of their report (contract §5.1). */
export class CustomerReportResponseDto {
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
    enum: REPORT_TARGET_TYPES,
    enumName: 'FeedReportTargetType',
    example: 'conversation',
    description: 'What was reported.',
  })
  targetType!: ReportTargetType;

  @ApiProperty({
    format: 'uuid',
    example: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
    description: 'The listing, buy request or conversation reported (UUID).',
  })
  targetId!: string;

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
    example: 'open',
    description: 'Its status; the app does not show it.',
  })
  status!: ReportStatus;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-27T06:18:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
