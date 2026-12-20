import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** A customer's rating of an order they received. */
export class CreateRatingDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 5,
    example: 5,
    description:
      'The order itself, 1 to 5: counts in the average of each product in it.',
  })
  @IsInt()
  @Min(1)
  @Max(5)
  orderStars!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 5,
    example: 4,
    description: 'The store, 1 to 5: counts in the store’s average.',
  })
  @IsInt()
  @Min(1)
  @Max(5)
  vendorStars!: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 5,
    example: 5,
    description: 'The delivery, 1 to 5. Leave out for a pickup order.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  deliveryStars?: number;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 500,
    example: 'اللحم طازج والتوصيل بالوقت',
    description:
      'Optional comment, 1 to 500 characters after trimming; shown publicly unless an admin hides it.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  comment?: string;
}
