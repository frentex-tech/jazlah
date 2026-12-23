import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A product's cook option as admins read it (KIT-API-1). */
export class ProductCookOptionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d1f2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The dish id (UUID).',
  })
  dishId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The dish name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({ example: 6, description: 'How many people one unit serves.' })
  servesPeople!: number;

  @ApiProperty({
    example: 6000,
    description: 'The extra per unit, in halalas, VAT included.',
  })
  extraPriceHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether the dish is active; customers are offered it only then, and only while an active kitchen cooks it.',
  })
  isActive!: boolean;
}
