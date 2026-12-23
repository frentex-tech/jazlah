import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PRODUCT_FULFILMENTS, type ProductFulfilment } from '@modules/catalog';
import { PublicAdhaSlotResponseDto } from './public-adha-slot-response.dto';

/** A season day, as customers see it. */
export class PublicAdhaDayResponseDto {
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
    type: [PublicAdhaSlotResponseDto],
    description: 'Its slots, by start time.',
  })
  slots!: PublicAdhaSlotResponseDto[];
}
