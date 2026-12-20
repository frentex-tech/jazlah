import { ApiProperty } from '@nestjs/swagger';
import { POPUP_FREQUENCIES } from '../popup-frequencies.constants';
import { CmsLinkResponseDto } from './cms-link-response.dto';

/** A pop-up to show now. */
export class PublicPopupResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d7e8f90-0000-4000-8000-000000000001',
    description: 'The pop-up’s id: report it seen with it.',
  })
  id!: string;

  @ApiProperty({ example: 'عرض العيد', description: 'Arabic title.' })
  titleAr!: string;

  @ApiProperty({ example: 'Eid offer', description: 'English title.' })
  titleEn!: string;

  @ApiProperty({
    example: 'خصم ١٠٪ على الذبائح حتى نهاية الأسبوع',
    description: 'Arabic text.',
  })
  bodyAr!: string;

  @ApiProperty({
    example: '10% off whole animals until the weekend',
    description: 'English text.',
  })
  bodyEn!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/popup.webp',
    description: 'The image’s public URL; null: text only.',
  })
  imageUrl!: string | null;

  @ApiProperty({
    type: CmsLinkResponseDto,
    nullable: true,
    description: 'What its button opens; null: it only closes.',
  })
  link!: CmsLinkResponseDto | null;

  @ApiProperty({
    enum: POPUP_FREQUENCIES,
    example: 'once',
    description:
      'For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.',
  })
  frequency!: (typeof POPUP_FREQUENCIES)[number];
}
