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
  ValidateIf,
} from 'class-validator';
import { REFUND_CHOICES } from '@modules/orders';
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
    enum: REFUND_CHOICES,
    example: 'card',
    description:
      'Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.',
  })
  @ValidateIf((body: ResolveComplaintDto) => body.refundHalalas > 0)
  @IsIn(REFUND_CHOICES)
  destination?: (typeof REFUND_CHOICES)[number];

  @ApiProperty({
    minLength: 3,
    maxLength: 1000,
    example: 'نعتذر منك، رجعنا لك المبلغ في المحفظة',
    description:
      'The answer the customer sees (and is notified of), 3 to 1000 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 1000)
  replyToCustomer!: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 1000,
    example: 'تم التواصل مع المتجر',
    description: 'An internal note, 1 to 1000 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  note?: string;
}
