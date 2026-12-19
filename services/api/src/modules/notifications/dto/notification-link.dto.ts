import { ApiProperty } from '@nestjs/swagger';
import { CAMPAIGN_LINK_KINDS } from '../domain/campaign-link-kinds.constants';
/** A campaign's deep link: open this product or category. */
export class NotificationLinkDto {
  @ApiProperty({
    enum: CAMPAIGN_LINK_KINDS,
    example: 'product',
    description: 'A product page or a category; ignore an unknown kind.',
  })
  kind!: (typeof CAMPAIGN_LINK_KINDS)[number];
  @ApiProperty({
    format: 'uuid',
    example: '3f2a1b4c-0000-4000-8000-000000000001',
    description: 'The product or category id.',
  })
  id!: string;
}
