import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';
import { REPORT_REASONS } from '../../domain/report-reasons.constants';
import { REPORT_TARGET_TYPES } from '../../domain/report-target-types.constants';
import type { ReportReason } from '../../domain/report-reason.type';
import type { ReportTargetType } from '../../domain/report-target-type.type';

/** The admin reports queue, filtered (contract §5.4). */
export class ListFeedReportsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: ['open', 'in_review', 'closed'],
    enumName: 'FeedReportTab',
    example: 'open',
    description:
      'The tab: `open` «جديدة», `in_review` «قيد المعالجة», `closed` «مغلقة» (`actioned` and `dismissed`).',
  })
  @IsOptional()
  @IsIn(['open', 'in_review', 'closed'])
  status?: 'open' | 'in_review' | 'closed';

  @ApiPropertyOptional({
    enum: REPORT_TARGET_TYPES,
    enumName: 'FeedReportTargetType',
    example: 'conversation',
    description: 'Only reports of this target type.',
  })
  @IsOptional()
  @IsIn(REPORT_TARGET_TYPES)
  targetType?: ReportTargetType;

  @ApiPropertyOptional({
    enum: REPORT_REASONS,
    enumName: 'FeedReportReason',
    example: 'fraud',
    description: 'Only reports with this reason.',
  })
  @IsOptional()
  @IsIn(REPORT_REASONS)
  reason?: ReportReason;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'الخرج',
    description:
      'Only reports about a post in this city, exact free text; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: '#2041',
    description:
      'A report number (`2041` or `#2041`) or part of the reporter’s or reported user’s name; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-11-01',
    description: 'Made on this Riyadh day or later, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-11-30',
    description: 'Made on this Riyadh day or earlier, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsCalendarDate()
  to?: string;
}
