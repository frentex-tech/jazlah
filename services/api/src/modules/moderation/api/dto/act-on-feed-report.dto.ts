import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';
import { MODERATION_NOTE_MAX_LENGTH } from '../../domain/moderation-note-max-length.constants';
import { POST_REMOVAL_REASONS } from '../../domain/post-removal-reasons.constants';
import { REPORT_ACTIONS } from '../../domain/report-actions.constants';
import type { PostRemovalReason } from '../../domain/post-removal-reason.type';
import type { ReportAction } from '../../domain/report-action.type';

/** An admin acts on a report (contract §5.4); the rules between the fields are the use case's. */
export class ActOnFeedReportDto {
  @ApiProperty({
    enum: REPORT_ACTIONS,
    enumName: 'FeedReportAction',
    example: 'remove_content',
    description:
      'One of the detail’s `allowedActions` (REPORT_ACTION_NOT_ALLOWED otherwise).',
  })
  @IsIn(REPORT_ACTIONS)
  action!: ReportAction;

  @ApiPropertyOptional({
    type: String,
    enum: POST_REMOVAL_REASONS,
    enumName: 'FeedPostRemovalReason',
    nullable: true,
    example: 'fraud',
    description:
      'The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).',
  })
  @IsOptional()
  @IsIn(POST_REMOVAL_REASONS)
  reasonCode?: PostRemovalReason | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MODERATION_NOTE_MAX_LENGTH,
    example: null,
    description:
      'Up to 500 characters; trimmed, empty becomes null. Required (`isNotEmpty`) for `ban`, where it is the reason the user is told, and for `remove_content` with `other`.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(0, MODERATION_NOTE_MAX_LENGTH)
  note?: string | null;
}
