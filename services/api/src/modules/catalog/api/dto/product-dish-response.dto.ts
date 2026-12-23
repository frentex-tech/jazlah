import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The dish a `cooked` product is (KIT-API-1). */
export class ProductDishResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d1f2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The dish id (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The dish name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;
}
