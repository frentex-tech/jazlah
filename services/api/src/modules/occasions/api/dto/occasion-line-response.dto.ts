import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PRODUCT_PACKAGINGS } from '@modules/catalog';
import { OccasionCookDishResponseDto } from './occasion-cook-dish-response.dto';
import { OccasionLineSizeResponseDto } from './occasion-line-size-response.dto';
import { OccasionNamedResponseDto } from './occasion-named-response.dto';

/** One product × size × quantity of a request or an estimate, with its options and price («تفاصيل الذبائح»). */
export class OccasionLineResponseDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: 'e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
    description:
      'The line (UUID); null in an estimate, where nothing is stored.',
  })
  id!: string | null;

  @ApiProperty({
    format: 'uuid',
    example: 'a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607',
    description: 'The product (UUID).',
  })
  productId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description:
      'The product’s name when the request was sent, e.g. «خروف نعيمي».',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.jazla-sa.com/p/naemi.jpg',
    description: 'The product’s first image; null when it had none.',
  })
  imageUrl!: string | null;

  @ApiProperty({
    type: OccasionLineSizeResponseDto,
    description: 'The size asked for.',
  })
  size!: OccasionLineSizeResponseDto;

  @ApiProperty({
    type: OccasionNamedResponseDto,
    nullable: true,
    description:
      'The cut: the one chosen, else the product’s first; null when the product has none.',
  })
  cutting!: OccasionNamedResponseDto | null;

  @ApiProperty({
    enum: PRODUCT_PACKAGINGS,
    nullable: true,
    example: 'vacuum',
    description:
      'The packaging: the one chosen, else the product’s first; null when the product has none.',
  })
  packaging!: string | null;

  @ApiProperty({
    type: [OccasionNamedResponseDto],
    description: 'The "without" items chosen («بدون»).',
  })
  exclusions!: OccasionNamedResponseDto[];

  @ApiProperty({
    type: OccasionCookDishResponseDto,
    nullable: true,
    description: 'The cook dish with its extra per animal; null without one.',
  })
  cookDish!: OccasionCookDishResponseDto | null;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description: 'How many carcasses, 1 to 100.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    example: 150_000,
    description:
      'The unit price at the estimate, halalas, VAT included: size + cut extra + packaging extra. Never changes.',
  })
  estimateUnitPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 150_000,
    description:
      'The unit price now, halalas: the estimate’s, or the admin quote’s carcass price.',
  })
  unitPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'The cook extra of the whole line, `cookDish.extraHalalas` × `quantity`, halalas; 0 without a dish.',
  })
  cookExtraHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 300_000,
    description:
      'The line’s total, halalas: unit price × quantity + the cook extra.',
  })
  totalHalalas!: number;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'The linked reserved animal this line sells (`linkedAnimal.id`): added by the admin quote at the animal’s agreed price, not priced by the carcass price (animals.md §4.4). Null on the lines the customer chose. Always sent by the API; optional in the schema only so clients built before it still parse.',
  })
  reservedAnimalId?: string | null;
}
