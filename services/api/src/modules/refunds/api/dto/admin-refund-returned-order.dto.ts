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
import { REFUND_CHOICES } from '@modules/orders';
import { trimText } from '@common/dto/trim-text';

/** An admin refunding a returned order (its card payment; the wallet part came back with the return), or the rest of a cancelled one, audited. */
export class AdminRefundReturnedOrderDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 500,
    example: 'رجع الطلب بعد تعذّر التوصيل',
    description:
      'Why, 3 to 500 characters; trimmed. Kept on the refund and in the audit log.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 500)
  reason!: string;

  @ApiProperty({
    enum: REFUND_CHOICES,
    example: 'card',
    description:
      'Where the money goes: `card` (back to the card that paid, as far as it takes it; the rest to the wallet) or `wallet`.',
  })
  @IsIn(REFUND_CHOICES)
  refundTo!: (typeof REFUND_CHOICES)[number];

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100_000_000,
    example: 5000,
    description:
      'How much to refund, in halalas, 1 to what can still be refunded (`refundableHalalas` of the order); left out: all of it. More: REFUND_EXCEEDS_PAID.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  refundHalalas?: number;
}
