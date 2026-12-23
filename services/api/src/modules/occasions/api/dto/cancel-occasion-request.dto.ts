import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** The customer cancels a request («إلغاء الطلب»). */
export class CancelOccasionRequestDto {
  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 500,
    example: 'تغيّر موعد المناسبة',
    description: 'Why, 1 to 500 characters; trimmed; optional.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  reason?: string;

  @ApiPropertyOptional({
    enum: ['card', 'wallet'],
    enumName: 'OccasionRefundTo',
    example: 'card',
    description:
      'Where a refund goes once something is paid (#122): `card` (default; any rest to the wallet) or `wallet`. Nothing is refunded before a payment.',
  })
  @IsOptional()
  @IsIn(['card', 'wallet'])
  refundTo?: 'card' | 'wallet';
}
