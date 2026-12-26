import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** A feed type's name in both languages, each 2 to 40 characters (feed.md §4.7). */
export class FeedTypeNameDto {
  @ApiProperty({
    description: 'The name in Arabic, 2 to 40 characters; trimmed.',
    minLength: 2,
    maxLength: 40,
    example: 'تبن قمح',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  ar!: string;

  @ApiProperty({
    description: 'The name in English, 2 to 40 characters; trimmed.',
    minLength: 2,
    maxLength: 40,
    example: 'Wheat straw',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  en!: string;
}
