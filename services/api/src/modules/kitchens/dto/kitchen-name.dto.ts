import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { KITCHEN_LIMITS } from '../kitchen-limits.constants';

const { min, max } = KITCHEN_LIMITS.name;

/** A kitchen's name in both languages, each unique among kitchens whatever the case. */
export class KitchenNameDto {
  @ApiProperty({
    minLength: min,
    maxLength: max,
    description: `The name in Arabic, ${min} to ${max} characters; trimmed. Taken by another kitchen: KITCHEN_NAME_TAKEN with \`details.field\` \`ar\`.`,
    example: 'مطبخ الريان',
  })
  @Transform(trimText)
  @IsString()
  @Length(min, max)
  ar!: string;

  @ApiProperty({
    minLength: min,
    maxLength: max,
    description: `The name in English, ${min} to ${max} characters; trimmed. Taken by another kitchen, in any case: KITCHEN_NAME_TAKEN with \`details.field\` \`en\`.`,
    example: 'Al Rayyan Kitchen',
  })
  @Transform(trimText)
  @IsString()
  @Length(min, max)
  en!: string;
}
