import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';
import { MODERATION_NOTE_MAX_LENGTH } from '../../domain/moderation-note-max-length.constants';
import { POST_REMOVAL_REASONS } from '../../domain/post-removal-reasons.constants';
import type { PostRemovalReason } from '../../domain/post-removal-reason.type';

/** An admin removes a listing or buy request (contract §5.3, §3.5). */
export class RemoveFeedPostDto {
  @ApiProperty({
    enum: POST_REMOVAL_REASONS,
    enumName: 'FeedPostRemovalReason',
    example: 'misleading',
    description: 'Why (§3.5); the app shows its label to the owner.',
  })
  @IsIn(POST_REMOVAL_REASONS)
  reasonCode!: PostRemovalReason;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MODERATION_NOTE_MAX_LENGTH,
    example: 'السعر لا يطابق الوصف',
    description:
      'Shown after the label, 0 to 500 characters; trimmed, empty becomes null. Required with `other` (VALIDATION_FAILED `isNotEmpty`).',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(0, MODERATION_NOTE_MAX_LENGTH)
  note?: string | null;
}
