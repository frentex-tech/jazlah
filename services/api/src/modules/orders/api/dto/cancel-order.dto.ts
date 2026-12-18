import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';
import { REFUND_DESTINATIONS } from '../../domain/refund-destinations.constants';
import { trimText } from '@common/dto/trim-text';

/** Cancelling an order, with where its refund goes. */
export class CancelOrderDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 500,
    example: 'غيرت رأيي',
    description:
      'Why, 3 to 500 characters; trimmed. Kept on the order and shown to the store.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 500)
  reason!: string;

  @ApiProperty({
    enum: REFUND_DESTINATIONS,
    example: 'wallet',
    description:
      'Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.',
  })
  @IsIn(REFUND_DESTINATIONS)
  refundTo!: (typeof REFUND_DESTINATIONS)[number];
}
