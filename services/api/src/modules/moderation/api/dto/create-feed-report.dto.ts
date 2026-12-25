import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';
import { MODERATION_NOTE_MAX_LENGTH } from '../../domain/moderation-note-max-length.constants';
import { REPORT_REASONS } from '../../domain/report-reasons.constants';
import { REPORT_TARGET_TYPES } from '../../domain/report-target-types.constants';
import type { ReportReason } from '../../domain/report-reason.type';
import type { ReportTargetType } from '../../domain/report-target-type.type';

/** A customer reports a listing, a buy request or a conversation (contract §5.1, «إرسال البلاغ»). */
export class CreateFeedReportDto {
  @ApiProperty({
    enum: REPORT_TARGET_TYPES,
    enumName: 'FeedReportTargetType',
    example: 'conversation',
    description:
      'What is reported; a `conversation` report needs the `chat` flag, the others `feed`.',
  })
  @IsIn(REPORT_TARGET_TYPES)
  targetType!: ReportTargetType;

  @ApiProperty({
    format: 'uuid',
    example: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
    description: 'The listing, buy request or conversation (UUID).',
  })
  @IsUUID()
  targetId!: string;

  @ApiProperty({
    enum: REPORT_REASONS,
    enumName: 'FeedReportReason',
    example: 'fraud',
    description: 'Why, one of the sheet’s four rows (§3.3).',
  })
  @IsIn(REPORT_REASONS)
  reason!: ReportReason;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MODERATION_NOTE_MAX_LENGTH,
    example: null,
    description: 'A note, 0 to 500 characters; trimmed, empty becomes null.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(0, MODERATION_NOTE_MAX_LENGTH)
  note?: string | null;
}
