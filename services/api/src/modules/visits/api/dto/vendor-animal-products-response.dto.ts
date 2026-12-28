import { ApiProperty } from '@nestjs/swagger';
import { VendorAnimalProductResponseDto } from './vendor-animal-product-response.dto';

/** The vendor's active carcass products, in the catalog's order; not paged. */
export class VendorAnimalProductsResponseDto {
  @ApiProperty({
    type: [VendorAnimalProductResponseDto],
    description: 'The products.',
  })
  items!: VendorAnimalProductResponseDto[];
}
