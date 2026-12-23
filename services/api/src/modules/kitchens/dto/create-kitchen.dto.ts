import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsDefined,
  IsIn,
  IsInt,
  IsOptional,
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

/** A new contracted kitchen. */
export class CreateKitchenDto {
  @ApiProperty({
    type: KitchenNameDto,
    description: 'The kitchen name in Arabic and English.',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => KitchenNameDto)
  name!: KitchenNameDto;

  @ApiProperty({
    minLength: city.min,
    maxLength: city.max,
    description: `The city, ${city.min} to ${city.max} characters after invisible format characters are removed and spaces trimmed.`,
    example: 'الرياض',
  })
  @Transform(toCompactText)
  @IsString()
  @Length(city.min, city.max)
  city!: string;

  @ApiProperty({
    minLength: address.min,
    maxLength: address.max,
    description: `The street address, ${address.min} to ${address.max} characters; on the courier's pickup point.`,
    example: 'طريق الملك فهد، حي العليا',
  })
  @Transform(toCompactText)
  @IsString()
  @Length(address.min, address.max)
  address!: string;

  @ApiProperty({
    type: KitchenLocationDto,
    description:
      'The pickup point on the map. Outside Saudi Arabia: VALIDATION_FAILED on `location` (constraint `isInSaudiArabia`).',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => KitchenLocationDto)
  @IsInSaudiArabia()
  location!: KitchenLocationDto;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'A Saudi mobile for the pickup point, any common form; stored E.164. Null or left out: none.',
    example: '0551234567',
  })
  @IsOptional()
  @SaudiMobileNumber()
  phone?: string | null;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    description:
      'The coverage zones the kitchen serves (UUIDs, from GET /v1/admin/coverage-zones), each once. Unknown: NOT_FOUND with `details.field` `zoneIds`.',
    example: ['5a6b7c8d-0000-4000-8000-000000000001'],
  })
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  zoneIds!: string[];

  @ApiProperty({
    type: [String],
    format: 'uuid',
    description:
      'The dishes the kitchen cooks (UUIDs, from GET /v1/admin/dishes), each once. Unknown: NOT_FOUND with `details.field` `dishIds`.',
    example: ['6d1f7c8d-0000-4000-8000-000000000001'],
  })
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  dishIds!: string[];

  @ApiProperty({
    minimum: dailyCapacity.min,
    maximum: dailyCapacity.max,
    description: `Dishes (the sum of job quantities) the kitchen takes per Riyadh day, ${dailyCapacity.min} to ${dailyCapacity.max}.`,
    example: 40,
  })
  @IsInt()
  @Min(dailyCapacity.min)
  @Max(dailyCapacity.max)
  dailyCapacity!: number;

  @ApiPropertyOptional({
    enum: KITCHEN_STATUSES,
    enumName: 'KitchenStatus',
    default: 'active',
    description: '`paused`: takes no new jobs. Left out: `active`.',
    example: 'active',
  })
  @IsOptional()
  @IsIn(KITCHEN_STATUSES)
  status?: KitchenStatus;
}
