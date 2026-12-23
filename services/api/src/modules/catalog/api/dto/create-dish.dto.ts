import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDefined,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { DISH_LIMITS } from '../../domain/dish-limits.constants';
import { DishNameDto } from './dish-name.dto';

/** A new dish (KIT-API-1, contract §5.1). */
export class CreateDishDto {
  @ApiProperty({
    type: DishNameDto,
    description: 'The dish name in Arabic and English, as customers see it.',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => DishNameDto)
  name!: DishNameDto;

  @ApiProperty({
    minimum: DISH_LIMITS.minServesPeople,
    maximum: DISH_LIMITS.maxServesPeople,
    example: 4,
    description: 'How many people one unit serves, 1 to 200.',
  })
  @IsInt()
  @Min(DISH_LIMITS.minServesPeople)
  @Max(DISH_LIMITS.maxServesPeople)
  servesPeople!: number;

  @ApiProperty({
    minimum: 0,
    maximum: DISH_LIMITS.maxCostHalalas,
    example: 9000,
    description:
      'What one unit costs JAZLA, in halalas (`9000` is 90.00 SAR), 0 to 10,000,000; for reports only, never shown to customers.',
  })
  @IsInt()
  @Min(0)
  @Max(DISH_LIMITS.maxCostHalalas)
  costHalalas!: number;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description:
      'Whether it is offered; left out: active. An inactive dish is not offered as a cook option and its cooked products are unavailable.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
