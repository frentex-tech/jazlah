import { ApiProperty } from '@nestjs/swagger';
import { POPUP_AUDIENCES } from '../popup-audiences.constants';
import { POPUP_FREQUENCIES } from '../popup-frequencies.constants';
import { CmsLinkResponseDto } from './cms-link-response.dto';

/** A pop-up, as the admin manages it. */
export class PopupResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d7e8f90-0000-4000-8000-000000000001',
    description: 'The pop-up’s id.',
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
    format: 'uuid',
    nullable: true,
    example: '0b9e6a1d-0000-4000-8000-000000000003',
    description: 'The image upload; null: text only.',
  })
  imageId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/popup.webp',
    description: 'The image’s public URL; null without one.',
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
    description: 'How often one customer sees it.',
  })
  frequency!: (typeof POPUP_FREQUENCIES)[number];

  @ApiProperty({
    enum: POPUP_AUDIENCES,
    example: 'all',
    description: 'Who sees it.',
  })
  audience!: (typeof POPUP_AUDIENCES)[number];

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-20T06:00:00.000Z',
    description: 'When it starts showing; null: at once.',
  })
  startsAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-27T21:00:00.000Z',
    description: 'When it stops showing; null: never.',
  })
  endsAt!: Date | null;

  @ApiProperty({ example: true, description: 'Switched on.' })
  isActive!: boolean;

  @ApiProperty({
    example: true,
    description: 'Showing in the app now: switched on and within its dates.',
  })
  isLive!: boolean;

  @ApiProperty({
    example: '2026-12-19T13:00:00.000Z',
    description: 'When it was created.',
  })
  createdAt!: Date;
}
