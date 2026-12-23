import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PRODUCT_FULFILMENTS, type ProductFulfilment } from '@modules/catalog';
import { AdhaCutResponseDto } from './adha-cut-response.dto';
import { AdhaSlotResponseDto } from './adha-slot-response.dto';

/** One season day, as the admin manages it. */
export class AdhaDayResponseDto {
  @ApiProperty({
    example: '2027-05-16',
    description: 'The day, Riyadh `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description:
      'Its name from its offset to `eidDate`: «يوم العيد», then the days of Tashreeq.',
  })
  label!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 10,
    description: 'Its day of Dhu al-Hijjah, 10 to 13.',
  })
  hijriDay!: number;

  @ApiProperty({
    enum: PRODUCT_FULFILMENTS,
    example: 'both',
    description: '`delivery`, `pickup` or `both`.',
  })
  methods!: ProductFulfilment;

  @ApiProperty({
    example: false,
    description: 'Whether a line with a cook option may book this day.',
  })
  cookingAllowed!: boolean;

  @ApiProperty({
    type: [AdhaCutResponseDto],
    description: 'The cutting styles this day offers, in the order saved.',
  })
  allowedCuts!: AdhaCutResponseDto[];

  @ApiProperty({
    type: [AdhaSlotResponseDto],
    description: 'Its slots, by start time.',
  })
  slots!: AdhaSlotResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 50,
    description:
      'Carcasses per vendor this day: the sum of its slots’ capacities.',
  })
  capacity!: number;
}
