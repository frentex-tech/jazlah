import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  ValidateIf,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsInSaudiArabia } from '@common/decorators/is-in-saudi-arabia.decorator';
import { toCompactText } from '@common/dto/to-compact-text';
import { SaudiMobileNumber } from '@common/phone/saudi-mobile-number.decorator';
import { KITCHEN_LIMITS } from '../kitchen-limits.constants';
import { KITCHEN_STATUSES } from '../kitchen-statuses.constants';
import type { KitchenStatus } from '../kitchen-status.type';
import { KitchenLocationDto } from './kitchen-location.dto';
import { KitchenNameDto } from './kitchen-name.dto';

const { city, address, dailyCapacity } = KITCHEN_LIMITS;

/** Changes to a kitchen; a field left out stays as it is; null is VALIDATION_FAILED (except `phone`). */
export class UpdateKitchenDto {
  @ApiPropertyOptional({
    type: KitchenNameDto,
    description: 'The new name in Arabic and English, both together.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsDefined()
  @ValidateNested()
  @Type(() => KitchenNameDto)
  name?: KitchenNameDto;

  @ApiPropertyOptional({
    minLength: city.min,
    maxLength: city.max,
    description: `The city, ${city.min} to ${city.max} characters.`,
    example: 'الرياض',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @Transform(toCompactText)
  @IsString()
  @Length(city.min, city.max)
  city?: string;

  @ApiPropertyOptional({
    minLength: address.min,
    maxLength: address.max,
    description: `The street address, ${address.min} to ${address.max} characters.`,
    example: 'طريق الملك فهد، حي العليا',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @Transform(toCompactText)
  @IsString()
  @Length(address.min, address.max)
  address?: string;

  @ApiPropertyOptional({
    type: KitchenLocationDto,
    description:
      'The new pickup point. Outside Saudi Arabia: VALIDATION_FAILED on `location` (constraint `isInSaudiArabia`).',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsDefined()
  @ValidateNested()
  @Type(() => KitchenLocationDto)
  @IsInSaudiArabia()
  location?: KitchenLocationDto;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'A Saudi mobile, any common form; null removes it.',
    example: '0551234567',
  })
  @IsOptional()
  @SaudiMobileNumber()
  phone?: string | null;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description:
      'Replaces the zones served, each once. Unknown: NOT_FOUND with `details.field` `zoneIds`.',
    example: ['5a6b7c8d-0000-4000-8000-000000000001'],
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  zoneIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description:
      'Replaces the dishes cooked, each once. Unknown: NOT_FOUND with `details.field` `dishIds`.',
    example: ['6d1f7c8d-0000-4000-8000-000000000001'],
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  dishIds?: string[];

  @ApiPropertyOptional({
    minimum: dailyCapacity.min,
    maximum: dailyCapacity.max,
    description: `Dishes per Riyadh day, ${dailyCapacity.min} to ${dailyCapacity.max}. Below today's load is allowed: it only stops new assignments.`,
    example: 40,
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsInt()
  @Min(dailyCapacity.min)
  @Max(dailyCapacity.max)
  dailyCapacity?: number;

  @ApiPropertyOptional({
    enum: KITCHEN_STATUSES,
    enumName: 'KitchenStatus',
    description:
      '`paused` stops new jobs (the jobs it has stay); `active` resumes.',
    example: 'paused',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsIn(KITCHEN_STATUSES)
  status?: KitchenStatus;
}
