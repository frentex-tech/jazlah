import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { PRODUCT_FULFILMENTS, type ProductFulfilment } from '@modules/catalog';
import { AdhaSlotDto } from './adha-slot.dto';

/** One day of the season, as the admin sends it. */
export class AdhaDayDto {
  @ApiProperty({
    example: '2027-05-16',
    description:
      'The day, Riyadh calendar `yyyy-MM-dd` (`isCalendarDate`): from `eidDate` to `eidDate` + 3 (`outsideEidDays`), once (`isNotRepeated`), not in the past unless already saved (`notPast`).',
  })
  @IsCalendarDate()
  date!: string;

  @ApiProperty({
    enum: PRODUCT_FULFILMENTS,
    example: 'both',
    description:
      'How orders of this day are fulfilled: `delivery`, `pickup` or `both`.',
  })
  @IsIn(PRODUCT_FULFILMENTS)
  methods!: ProductFulfilment;

  @ApiProperty({
    example: false,
    description: 'Whether a line with a cook option may book this day.',
  })
  @IsBoolean()
  cookingAllowed!: boolean;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    example: ['0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21'],
    description:
      'The cutting styles this day offers, 1 to 50, each an active cutting style (`unknownCut`) named once (`isNotRepeated`); shown in this order.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsUUID('all', { each: true })
  allowedCutIds!: string[];

  @ApiProperty({
    type: [AdhaSlotDto],
    description: 'The booking slots of the day, 1 to 12.',
  })
  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => AdhaSlotDto)
  slots!: AdhaSlotDto[];
}
