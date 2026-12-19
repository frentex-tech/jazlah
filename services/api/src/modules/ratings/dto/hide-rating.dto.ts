import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** Hiding a rating's comment from the public. */
export class HideRatingDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 200,
    example: 'ألفاظ غير لائقة',
    description:
      'Why, 1 to 200 characters after trimming; kept on the rating and in the audit log.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 200)
  reason!: string;
}
