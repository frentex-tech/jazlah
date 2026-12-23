import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  ValidateNested,
} from 'class-validator';
import { PRODUCT_LIMITS } from '../../domain/product-limits.constants';
import { CookOptionDto } from './cook-option.dto';

/** A product's whole list of cook options (KIT-API-1), replacing the stored one. */
export class ReplaceProductCookingDto {
  @ApiProperty({
    type: [CookOptionDto],
    maxItems: PRODUCT_LIMITS.cookOptions,
    description:
      'Every cook option the product offers, at most 30, each dish once (VALIDATION_FAILED `isNotRepeated` on `cookOptions.<i>.dishId`); empty: none.',
  })
  @IsDefined()
  @IsArray()
  @ArrayMaxSize(PRODUCT_LIMITS.cookOptions)
  @ValidateNested({ each: true })
  @Type(() => CookOptionDto)
  cookOptions!: CookOptionDto[];
}
