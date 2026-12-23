import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PRODUCT_FULFILMENTS, type ProductFulfilment } from '@modules/catalog';
import { AdhaDayCutResponseDto } from './adha-day-cut-response.dto';
import { AdhaVendorSlotResponseDto } from './adha-vendor-slot-response.dto';

/** A season day for one vendor: its slots with what is left, and which cuts it allows. */
export class PublicAdhaVendorDayResponseDto {
  @ApiProperty({
    example: '2027-05-16',
    description: 'The day, Riyadh `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name: «يوم العيد», then the days of Tashreeq.',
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
    type: 'integer',
    example: 50,
    description:
      'The sum of the slots’ capacities, in carcasses for the vendor.',
  })
  capacity!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'The sum of the slots’ `remaining`.',
  })
  remaining!: number;

  @ApiProperty({
    example: true,
    description:
      'False when `remaining` is 0, when `phase` is `closed`, or when the day is past its cut-off (`cutoffs.adha` of the operations settings, or after `lastBookingDate`).',
  })
  isAvailable!: boolean;

  @ApiProperty({
    type: [AdhaVendorSlotResponseDto],
    description: 'Its slots, by start time.',
  })
  slots!: AdhaVendorSlotResponseDto[];

  @ApiProperty({
    type: [AdhaDayCutResponseDto],
    description:
      'The cutting styles the vendor’s visible Adha products offer (only `productId`’s when sent), each with whether this day allows it.',
  })
  cuts!: AdhaDayCutResponseDto[];
}
