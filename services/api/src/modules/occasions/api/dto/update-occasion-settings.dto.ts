import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsInt,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { TimeWindowDto } from '@common/dto/time-window.dto';

/** The whole set of occasion rules; every field is required (a replace, not a patch). */
export class UpdateOccasionSettingsDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 30,
    description:
      'The deposit’s share of a quote in percent, 1 to 100 (100: no balance).',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  depositPct!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 5,
    description:
      'More carcasses than this in a request: an admin quotes it. 1 to 100.',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  reviewThresholdCarcasses!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100000000,
    example: 1000000,
    description:
      'An estimate above this, in halalas: an admin quotes it. 0 to 100000000.',
  })
  @IsInt()
  @Min(0)
  @Max(100000000)
  reviewThresholdHalalas!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 30,
    example: 1,
    description:
      'The balance is due at 00:00 Riyadh this many days before the event. 0 to 30.',
  })
  @IsInt()
  @Min(0)
  @Max(30)
  balanceDueDaysBefore!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 168,
    example: 48,
    description: 'How long a quote lasts, in hours. 1 to 168.',
  })
  @IsInt()
  @Min(1)
  @Max(168)
  quoteValidityHours!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 1000,
    example: 20,
    description: 'Occasion carcasses per event day. 1 to 1000.',
  })
  @IsInt()
  @Min(1)
  @Max(1000)
  carcassesPerDay!: number;

  @ApiProperty({
    type: [TimeWindowDto],
    minItems: 1,
    maxItems: 6,
    description:
      'The arrival windows (Riyadh), 1 to 6; each ends after it starts (`endBeforeStart`) and none overlap (`overlap`), else VALIDATION_FAILED.',
  })
  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => TimeWindowDto)
  arrivalWindows!: TimeWindowDto[];

  @ApiProperty({
    type: [String],
    format: 'uuid',
    maxItems: 20,
    example: ['a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607'],
    description:
      'The products on offer, in display order, 0 to 20, no repeats; each must be the platform vendor’s (`platformVendorProduct`).',
  })
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  productIds!: string[];
}
