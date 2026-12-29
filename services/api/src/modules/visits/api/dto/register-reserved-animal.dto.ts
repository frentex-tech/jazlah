import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';

/** The animal a customer chose during a visit, as the vendor registers it (animals.md §4.1). */
export class RegisterReservedAnimalDto {
  @ApiProperty({
    format: 'uuid',
    example: '5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a',
    description:
      'The product (UUID): one of this vendor’s active carcass products, from GET /v1/vendor/animals/products.',
  })
  @IsUUID()
  productId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '9e8d7c6b-5a4f-4e3d-8c1b-0a9f8e7d6c5b',
    description: 'The size (UUID): one of that product’s `sizes[].id`.',
  })
  @IsUUID()
  sizeId!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 32,
    example: 'SA-4471',
    description:
      'The ear tag number, 1 to 32 characters after trimming; unique among this vendor’s animals that are not cancelled (ANIMAL_TAG_TAKEN).',
  })
  @Transform(trimText)
  @IsString()
  @CharLength(1, 32)
  tagNumber!: string;

  @ApiPropertyOptional({
    type: 'number',
    nullable: true,
    minimum: 0.1,
    maximum: 2000,
    example: 38.5,
    description:
      'The weight in kg, 0.1 to 2000 with at most one decimal; null or left out: not entered.',
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 1 })
  @Min(0.1)
  @Max(2000)
  weightKg?: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 0,
    maximum: 240,
    example: 14,
    description: 'The age in months, 0 to 240; null or left out: not entered.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(240)
  ageMonths?: number | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
    description:
      'A photo: the vendor’s own confirmed upload of purpose `visits.animal-photo` (MEDIA_NOT_FOUND otherwise); null or left out: none.',
  })
  @IsOptional()
  @IsUUID()
  photoMediaId?: string | null;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100_000_000,
    example: 210_000,
    description:
      'The agreed price in halalas, VAT included, 1 to 100,000,000; it includes slaughter and cutting («شامل الذبح والتقطيع»).',
  })
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  agreedPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 50_000,
    description:
      'The deposit in halalas, 0 to the agreed price (ANIMAL_DEPOSIT_TOO_HIGH above it). 0 skips the deposit step: the animal starts `deposit_paid`.',
  })
  @IsInt()
  @Min(0)
  depositHalalas!: number;
}
