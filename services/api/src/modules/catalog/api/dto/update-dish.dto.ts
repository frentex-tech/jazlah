import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsBoolean,
  IsInt,
  ValidateIf,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { DISH_LIMITS } from '../../domain/dish-limits.constants';
import { DishNameDto } from './dish-name.dto';

/** Changes to a dish (KIT-API-1); a field left out stays as it is; null is VALIDATION_FAILED. */
export class UpdateDishDto {
  @ApiPropertyOptional({
    type: DishNameDto,
    description:
      'The new name in Arabic and English, both together; left out: the name stays.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsDefined()
  @ValidateNested()
  @Type(() => DishNameDto)
  name?: DishNameDto;

  @ApiPropertyOptional({
    minimum: DISH_LIMITS.minServesPeople,
    maximum: DISH_LIMITS.maxServesPeople,
    example: 6,
    description: 'How many people one unit serves, 1 to 200.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsInt()
  @Min(DISH_LIMITS.minServesPeople)
  @Max(DISH_LIMITS.maxServesPeople)
  servesPeople?: number;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: DISH_LIMITS.maxCostHalalas,
    example: 9500,
    description:
      'What one unit costs JAZLA, in halalas, 0 to 10,000,000; for reports only.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(DISH_LIMITS.maxCostHalalas)
  costHalalas?: number;

  @ApiPropertyOptional({
    example: false,
    description:
      '`false`: no longer offered (its cook options are hidden, its cooked products unavailable); `true`: offered again.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
