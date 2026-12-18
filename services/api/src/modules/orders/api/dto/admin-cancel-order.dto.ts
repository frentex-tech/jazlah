import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { REFUND_CHOICES } from '../../domain/refund-choices.constants';
import { trimText } from '@common/dto/trim-text';

/** An admin cancelling an order at any stage before delivery, with a full or partial refund (audited). */
export class AdminCancelOrderDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 500,
    example: 'العميل طلب الإلغاء بالهاتف',
    description:
      'Why, 3 to 500 characters; trimmed. Kept on the order and in the audit log.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 500)
  reason!: string;

  @ApiProperty({
    enum: REFUND_CHOICES,
    example: 'wallet',
    description:
      'Where the money goes: `card` (back to the card that paid; otherwise the wallet) or `wallet`.',
  })
  @IsIn(REFUND_CHOICES)
  refundTo!: (typeof REFUND_CHOICES)[number];

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 100_000_000,
    example: 5000,
    description:
      'How much to refund, in halalas, 0 to what can still be refunded; left out: all of it. More: REFUND_EXCEEDS_PAID.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  refundHalalas?: number;
}
