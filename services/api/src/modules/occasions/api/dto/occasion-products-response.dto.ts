import { ApiProperty } from '@nestjs/swagger';
import { PublicProductResponseDto } from '@modules/catalog';

/** The products a request can ask for, in the admin’s order: the animal chips of «اختر الذبيحة». */
export class OccasionProductsResponseDto {
  @ApiProperty({
    type: [PublicProductResponseDto],
    description:
      'The products, as the public product page shows them; empty while none is offered.',
  })
  items!: PublicProductResponseDto[];
}
