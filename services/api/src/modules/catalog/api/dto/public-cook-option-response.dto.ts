import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A cook option a customer may choose, «اطبخها لي» (KIT-API-1). */
export class PublicCookOptionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d1f2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'The dish id (UUID): send it as `cookDishId` on the cart line.',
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
    description:
      'The extra per unit, in halalas, VAT included; multiplied by the quantity.',
  })
  extraPriceHalalas!: number;
}
