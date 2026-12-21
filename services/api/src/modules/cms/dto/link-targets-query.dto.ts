import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { CMS_LINK_TARGET_KINDS } from '../cms-link-target-kinds.constants';

/** What the banner and pop-up link picker searches. */
export class LinkTargetsQueryDto {
  @ApiProperty({
    enum: CMS_LINK_TARGET_KINDS,
    example: 'product',
    description: 'What to list: the `link.kind` the picker fills.',
  })
  @IsIn(CMS_LINK_TARGET_KINDS)
  type!: (typeof CMS_LINK_TARGET_KINDS)[number];

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'نعيمي',
    description:
      'Text the name must contain (Arabic or English; surrounding spaces removed, then 1 to 100 characters). Products match as the public product search does, stores as the admin store list does. Left out: the first ones.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(1, 100)
  q?: string;
}
