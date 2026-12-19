import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsOptional, IsUUID, ValidateNested } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { toOptionalText } from '@common/dto/to-optional-text';
import { StoryLinkDto } from './story-link.dto';

/** A story a vendor or Jazlah posts about its offers (FR-STR-02). */
export class CreateOfferStoryDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b9e6a1d-2f3c-4d5e-8a7b-6c5d4e3f2a1b',
    description:
      'The confirmed `stories.media` upload of this user (a photo, or a video of at most 30 seconds): `POST /v1/{vendor|admin}/media/uploads`, upload, then confirm. MEDIA_NOT_FOUND for another file, MEDIA_NOT_READY before it is confirmed.',
  })
  @IsUUID()
  mediaId!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 300,
    example: 'عرض نهاية الأسبوع على النعيمي',
    description:
      '1 to 300 characters; trimmed, and blank or left out is no caption.',
  })
  @Transform(toOptionalText)
  @IsOptional()
  @CharLength(1, 300)
  caption?: string | null;

  @ApiPropertyOptional({
    type: StoryLinkDto,
    nullable: true,
    description: 'Where the story leads; left out or null for nowhere.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryLinkDto)
  link?: StoryLinkDto | null;
}
