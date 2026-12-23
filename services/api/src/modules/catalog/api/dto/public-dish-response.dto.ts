import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A dish chip of the public catalog (KIT-API-1). */
export class PublicDishResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d1f2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'The dish id (UUID): list its products with GET /v1/public/products?dishId=….',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The dish name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({ example: 4, description: 'How many people one unit serves.' })
  servesPeople!: number;
}
