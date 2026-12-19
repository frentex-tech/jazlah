import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID, IsUrl, MaxLength } from 'class-validator';
import { CMS_LINK_KINDS } from '../cms-link-kinds.constants';

/** What a banner or pop-up opens. */
export class CmsLinkDto {
  @ApiProperty({
    enum: CMS_LINK_KINDS,
    example: 'product',
    description:
      'product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).',
  })
  @IsIn(CMS_LINK_KINDS)
  kind!: (typeof CMS_LINK_KINDS)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3f2a1b4c-0000-4000-8000-000000000001',
    description:
      'The product, category or store (UUID). Only with those kinds.',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({
    maxLength: 2000,
    example: 'https://jazla-sa.com/eid',
    description: 'An https web page. Only with kind `url`.',
  })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  url?: string;
}
