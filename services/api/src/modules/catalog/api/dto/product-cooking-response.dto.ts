import { ApiProperty } from '@nestjs/swagger';
import { ProductCookOptionResponseDto } from './product-cook-option-response.dto';

/** A product's cook options, «اطبخها لي» (KIT-API-1, contract §5.4). */
export class ProductCookingResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The product id (UUID).',
  })
  productId!: string;

  @ApiProperty({
    type: [ProductCookOptionResponseDto],
    description: 'Every cook option stored, by dish name; empty: none.',
  })
  cookOptions!: ProductCookOptionResponseDto[];
}
