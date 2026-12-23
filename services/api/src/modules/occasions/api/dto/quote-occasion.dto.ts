import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** An admin’s price for a request (contract §4.2). */
export class QuoteOccasionDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100_000_000,
    example: 118000,
    description:
      'The price of one carcass in halalas, VAT included; replaces every line’s unit price. 1 to 100000000.',
  })
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  carcassUnitHalalas!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100_000_000,
    example: 49567,
    description: 'Slaughter, cutting and packing, in halalas. 0 to 100000000.',
  })
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  servicesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100_000_000,
    example: 5000,
    description: 'Delivery, in halalas. 0 to 100000000.',
  })
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  deliveryHalalas!: number;

  @ApiPropertyOptional({
    type: String,
    maxLength: 500,
    example: 'شامل الذبح والتقطيع',
    description: 'A note the customer sees, up to 500 characters; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(500)
  note?: string;
}
