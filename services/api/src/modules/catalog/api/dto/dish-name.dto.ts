import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { DISH_LIMITS } from '../../domain/dish-limits.constants';

/** A dish's name in both languages, each 2 to 60 characters. */
export class DishNameDto {
  @ApiProperty({
    description:
      'The name in Arabic, 2 to 60 characters; trimmed. No two dishes share one (letter case ignored): DISH_NAME_TAKEN `field` `ar`.',
    minLength: DISH_LIMITS.nameMinLength,
    maxLength: DISH_LIMITS.nameMaxLength,
    example: 'مندي لحم',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(DISH_LIMITS.nameMinLength)
  @MaxLength(DISH_LIMITS.nameMaxLength)
  ar!: string;

  @ApiProperty({
    description:
      'The name in English, 2 to 60 characters; trimmed. No two dishes share one (letter case ignored): DISH_NAME_TAKEN `field` `en`.',
    minLength: DISH_LIMITS.nameMinLength,
    maxLength: DISH_LIMITS.nameMaxLength,
    example: 'Lamb mandi',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(DISH_LIMITS.nameMinLength)
  @MaxLength(DISH_LIMITS.nameMaxLength)
  en!: string;
}
