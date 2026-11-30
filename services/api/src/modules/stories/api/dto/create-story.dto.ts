import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsUUID } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { toOptionalText } from '@common/dto/to-optional-text';

/** A story a customer posts for an order they received. */
export class CreateStoryDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a1c2e-1b2d-4c5e-8f90-1a2b3c4d5e6f',
    description:
      'The customer’s own order, delivered or collected (STORY_ORDER_NOT_DELIVERED before; NOT_FOUND for another’s). One story per order (STORY_ALREADY_EXISTS).',
  })
  @IsUUID()
  orderId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '0b9e6a1d-2f3c-4d5e-8a7b-6c5d4e3f2a1b',
    description:
      'The confirmed `stories.media` upload of this customer (a photo or an MP4 video): `POST /v1/customer/media/uploads`, upload, then confirm. MEDIA_NOT_FOUND for another file, MEDIA_NOT_READY before it is confirmed.',
  })
  @IsUUID()
  mediaId!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 300,
    example: 'مفطح العزيمة وصل طازج وفي وقته',
    description:
      'What the customer says about it, 1 to 300 characters; trimmed, and blank or left out is no caption.',
  })
  @Transform(toOptionalText)
  @IsOptional()
  @CharLength(1, 300)
  caption?: string | null;
}
