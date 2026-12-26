import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';
import { MODERATION_NOTE_MAX_LENGTH } from '../../domain/moderation-note-max-length.constants';
import { SELLER_REJECTION_REASONS } from '../../domain/seller-rejection-reasons.constants';
import type { SellerRejectionReason } from '../../domain/seller-rejection-reason.type';

/** An admin rejects a seller application (contract §5.2, §3.5). */
export class RejectSellerApplicationDto {
  @ApiProperty({
    enum: SELLER_REJECTION_REASONS,
    enumName: 'FeedSellerRejectionReason',
    example: 'incomplete_info',
    description: 'Why (§3.5); the app shows its label to the applicant.',
  })
  @IsIn(SELLER_REJECTION_REASONS)
  reasonCode!: SellerRejectionReason;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MODERATION_NOTE_MAX_LENGTH,
    example: 'صورة السجل غير واضحة',
    description:
      'Shown after the label, 0 to 500 characters; trimmed, empty becomes null. Required with `other` (VALIDATION_FAILED `isNotEmpty`).',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(0, MODERATION_NOTE_MAX_LENGTH)
  note?: string | null;
}
