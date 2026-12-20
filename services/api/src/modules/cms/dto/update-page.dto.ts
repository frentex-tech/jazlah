import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** A static page's new content. */
export class UpdatePageDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 50000,
    example: '# الشروط والأحكام\n\nباستخدامك تطبيق جزلة…',
    description: 'Arabic markdown, 1 to 50000 characters after trimming.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 50000)
  contentAr!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 50000,
    example: '# Terms of use\n\nBy using the Jazlah app…',
    description: 'English markdown, 1 to 50000 characters after trimming.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 50000)
  contentEn!: string;
}
