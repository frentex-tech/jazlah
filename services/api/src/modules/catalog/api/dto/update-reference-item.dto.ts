import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { LocalizedNameDto } from '@common/dto/localized-name.dto';
import { MAX_SORT_ORDER } from '../../domain/ordered-reference-lists.constants';

/** Changes to an admin list entry; a field left out stays as it is, null is refused (VALIDATION_FAILED) except for `imageMediaId`. */
export class UpdateReferenceItemDto {
  @ApiPropertyOptional({
    type: LocalizedNameDto,
    description:
      'The new name in Arabic and English, both together; left out: the name stays.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @ValidateNested()
  @Type(() => LocalizedNameDto)
  name?: LocalizedNameDto;

  @ApiPropertyOptional({
    example: false,
    description:
      '`false`: the entry can no longer be chosen for a product (products using it keep it), and an inactive category hides its products from the public catalog; `true`: back in use. Left out: unchanged.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: MAX_SORT_ORDER,
    description:
      'Categories only: the display order, lower first (0 by default). Another list refuses it (VALIDATION_FAILED `isOrderedList`).',
    example: 1,
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_SORT_ORDER)
  sortOrder?: number;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'Categories only: the new image, the id (UUID) of a `catalog.category-image` file the signed-in admin uploaded and confirmed (MEDIA_NOT_FOUND, MEDIA_NOT_READY otherwise); null removes the image; left out: unchanged. Another list refuses it, even null (VALIDATION_FAILED `isCategoryList`).',
  })
  @IsOptional()
  @IsUUID()
  imageMediaId?: string | null;

  @ApiPropertyOptional({
    example: true,
    description:
      'Categories only: `true` marks its products as whole animals, the only ones a vendor can register as a reserved animal (farm visits); `false` unmarks it (animals already registered keep their product). Left out: unchanged. Another list refuses it (VALIDATION_FAILED `isCategoryList`).',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsBoolean()
  isWholeAnimal?: boolean;
}
