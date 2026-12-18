import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { CANCEL_REASONS } from '../../domain/cancel-reasons.constants';
import { REFUND_CHOICES } from '../../domain/refund-choices.constants';
import { trimText } from '@common/dto/trim-text';

/** A customer cancelling an order, with where its refund goes. */
export class CancelOrderDto {
  @ApiProperty({
    enum: CANCEL_REASONS,
    example: 'changed_mind',
    description: 'Why.',
  })
  @IsIn(CANCEL_REASONS)
  reason!: (typeof CANCEL_REASONS)[number];

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 500,
    example: 'بغيت أغيّر الموعد',
    description: 'More words, 1 to 500 characters; trimmed. Kept on the order.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 500)
  note?: string;

  @ApiProperty({
    enum: REFUND_CHOICES,
    example: 'wallet',
    description:
      'Where the money goes: `card` (back to the card that paid; only when the quote’s `originalAllowed` is true) or `wallet`.',
  })
  @IsIn(REFUND_CHOICES)
  refundTo!: (typeof REFUND_CHOICES)[number];
}
