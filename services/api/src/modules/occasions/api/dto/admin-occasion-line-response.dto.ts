import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { AdminOccasionLineSizeResponseDto } from './admin-occasion-line-size-response.dto';
import { AdminOccasionNamedResponseDto } from './admin-occasion-named-response.dto';

/** One product × size × quantity of a request, priced. */
export class AdminOccasionLineResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '8d9e0f1a-2b3c-4d4e-9f50-6a7b8c9d0e1f',
    description: 'The line (UUID).',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b',
    description: 'The product (UUID).',
  })
  productId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The product’s name when the request was made.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The product’s picture; null when it had none.',
  })
  imageUrl!: string | null;

  @ApiProperty({
    type: AdminOccasionLineSizeResponseDto,
    description: 'The size.',
  })
  size!: AdminOccasionLineSizeResponseDto;

  @ApiProperty({
    type: AdminOccasionNamedResponseDto,
    nullable: true,
    description: 'The cut; null when the product has none.',
  })
  cutting!: AdminOccasionNamedResponseDto | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'vacuum',
    description: 'The packaging; null when the product has none.',
  })
  packaging!: string | null;

  @ApiProperty({
    type: [AdminOccasionNamedResponseDto],
    description: 'The items left out.',
  })
  exclusions!: AdminOccasionNamedResponseDto[];

  @ApiProperty({
    type: AdminOccasionNamedResponseDto,
    nullable: true,
    description: 'The cook dish; null without one.',
  })
  cookDish!: AdminOccasionNamedResponseDto | null;

  @ApiProperty({
    type: 'integer',
    example: 8,
    description: 'How many carcasses.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    example: 138000,
    description:
      'The unit price when the request was made, in halalas; never changes.',
  })
  estimateUnitPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 118000,
    description:
      'The unit price now, in halalas: the estimate’s, or the admin quote’s `carcassUnitHalalas`.',
  })
  unitPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description: 'The cook dish’s extra for the whole line, in halalas.',
  })
  cookExtraHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 944000,
    description: 'Unit price × quantity + the cook extra, in halalas.',
  })
  totalHalalas!: number;
}
