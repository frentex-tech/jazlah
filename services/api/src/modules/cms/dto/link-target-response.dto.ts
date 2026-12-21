import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A product, category or store a banner's or pop-up's link can open. */
export class LinkTargetResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3f2a1b4c-0000-4000-8000-000000000001',
    description: 'Send it as `link.id`.',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The product’s, category’s or store’s name.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description: 'A product’s store; null for a category or a store.',
  })
  vendorName!: LocalizedTextResponseDto | null;
}
