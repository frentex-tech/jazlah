import { ApiProperty } from '@nestjs/swagger';
import { CMS_LINK_KINDS } from '../cms-link-kinds.constants';

/** What a banner or pop-up opens. */
export class CmsLinkResponseDto {
  @ApiProperty({
    enum: CMS_LINK_KINDS,
    example: 'product',
    description:
      'Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.',
  })
  kind!: (typeof CMS_LINK_KINDS)[number];

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '3f2a1b4c-0000-4000-8000-000000000001',
    description: 'The product, category or store; null for other kinds.',
  })
  id!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The https web page; null for other kinds.',
  })
  url!: string | null;
}
