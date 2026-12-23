import { ApiProperty } from '@nestjs/swagger';
import { CmsLinkResponseDto } from './cms-link-response.dto';

/** A banner, as the admin manages it. */
export class BannerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5c6d7e8f-0000-4000-8000-000000000001',
    description: 'The banner’s id.',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '0b9e6a1d-0000-4000-8000-000000000001',
    description: 'The Arabic image upload.',
  })
  imageArId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '0b9e6a1d-0000-4000-8000-000000000002',
    description: 'The English image upload.',
  })
  imageEnId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/ar.webp',
    description: 'The Arabic image’s public URL; null if the file is gone.',
  })
  imageArUrl!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/en.webp',
    description: 'The English image’s public URL; null if the file is gone.',
  })
  imageEnUrl!: string | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '0b9e6a1d-0000-4000-8000-000000000003',
    description:
      'The Arabic phone image upload; null: phones show the wide Arabic image.',
  })
  phoneImageArId!: string | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '0b9e6a1d-0000-4000-8000-000000000004',
    description:
      'The English phone image upload; null: phones show the wide English image.',
  })
  phoneImageEnId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/ar-phone.webp',
    description:
      'The Arabic phone image’s public URL (4:3); null: show `imageArUrl` on phones too.',
  })
  phoneImageArUrl!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/cms/image/2026/12/en-phone.webp',
    description:
      'The English phone image’s public URL (4:3); null: show `imageEnUrl` on phones too.',
  })
  phoneImageEnUrl!: string | null;

  @ApiProperty({
    type: CmsLinkResponseDto,
    nullable: true,
    description: 'What it opens; null: nothing.',
  })
  link!: CmsLinkResponseDto | null;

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

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Position, lowest first.',
  })
  sortOrder!: number;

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
