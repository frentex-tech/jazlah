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
import { REFUND_DESTINATIONS } from '@modules/orders';
import { trimText } from '@common/dto/trim-text';

/** Resolving a complaint, with an optional refund. */
export class ResolveComplaintDto {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100_000_000,
    example: 5000,
    description:
      'The refund, in halalas, 0 (none) to the order’s `refundableHalalas`; more: REFUND_EXCEEDS_PAID.',
  })
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  refundHalalas!: number;

  @ApiPropertyOptional({
    enum: REFUND_DESTINATIONS,
    example: 'wallet',
    description:
      'Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.',
  })
  @IsOptional()
  @IsIn(REFUND_DESTINATIONS)
  destination?: (typeof REFUND_DESTINATIONS)[number];

  @ApiProperty({
    minLength: 3,
    maxLength: 500,
    example: 'نعتذر منك، رجعنا لك المبلغ في المحفظة',
    description:
      'The answer the customer sees (and is notified of), 3 to 500 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 500)
  replyToCustomer!: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 500,
    example: 'تم التواصل مع المتجر',
    description: 'An internal note, 1 to 500 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 500)
  note?: string;
}
