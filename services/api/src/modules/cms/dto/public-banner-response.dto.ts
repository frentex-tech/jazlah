import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CmsLinkResponseDto } from './cms-link-response.dto';

/**
 * A banner showing now. The phone images are optional in the contract, though always sent:
 * a generated client then still reads banners from an API that predates them.
 */
export class PublicBannerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5c6d7e8f-0000-4000-8000-000000000001',
    description: 'The banner’s id.',
  })
  id!: string;

  @ApiProperty({
    example: 'https://cdn.example.com/cms/image/2026/12/ar.webp',
    description: 'The image for Arabic; stable public URL.',
  })
  imageArUrl!: string;

  @ApiProperty({
    example: 'https://cdn.example.com/cms/image/2026/12/en.webp',
    description: 'The image for English; stable public URL.',
  })
  imageEnUrl!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/ar-phone.webp',
    description:
      'The Arabic phone image’s public URL (4:3); null: show `imageArUrl` on phones too.',
  })
  phoneImageArUrl?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/en-phone.webp',
    description:
      'The English phone image’s public URL (4:3); null: show `imageEnUrl` on phones too.',
  })
  phoneImageEnUrl?: string | null;

  @ApiProperty({
    type: CmsLinkResponseDto,
    nullable: true,
    description: 'What a tap opens; null: nothing.',
  })
  link!: CmsLinkResponseDto | null;
}
