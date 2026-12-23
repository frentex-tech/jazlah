import { ApiProperty } from '@nestjs/swagger';
import { PublicDishResponseDto } from './public-dish-response.dto';

/** The public dish chips, whole (KIT-API-1). */
export class PublicDishListResponseDto {
  @ApiProperty({
    type: [PublicDishResponseDto],
    description:
      'Every active dish that some active kitchen cooks and at least one buyable cooked product is, by Arabic name; empty when none.',
  })
  items!: PublicDishResponseDto[];
}
