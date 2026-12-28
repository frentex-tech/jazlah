import { ApiProperty } from '@nestjs/swagger';
import { PRODUCT_PACKAGINGS } from '@modules/catalog';

/** A packaging the animal's product offers, with its price. */
export class AnimalPackagingResponseDto {
  @ApiProperty({
    enum: PRODUCT_PACKAGINGS,
    enumName: 'ProductPackaging',
    example: 'vacuum',
    description: 'The packaging, sent back as `packaging`.',
  })
  packaging!: (typeof PRODUCT_PACKAGINGS)[number];

  @ApiProperty({ example: 'تفريغ هواء', description: 'The Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'Vacuum', description: 'The English name.' })
  nameEn!: string;

  @ApiProperty({
    type: 'integer',
    example: 1_500,
    description: 'Its price in halalas, VAT included, added to the order line.',
  })
  priceHalalas!: number;

  @ApiProperty({
    example: false,
    description: 'Whether it is the product’s default packaging.',
  })
  isDefault!: boolean;
}
