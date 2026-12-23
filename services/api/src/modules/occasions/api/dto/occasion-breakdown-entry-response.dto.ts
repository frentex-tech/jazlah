import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { OCCASION_BREAKDOWN_KINDS } from '../../domain/occasion-breakdown-kinds.constants';
import type { OccasionBreakdownKind } from '../../domain/occasion-breakdown-kind.type';

/** One row of «ملخص السعر». The total is the sum of every row but `vat`. */
export class OccasionBreakdownEntryResponseDto {
  @ApiProperty({
    enum: OCCASION_BREAKDOWN_KINDS,
    enumName: 'OccasionBreakdownKind',
    example: 'line',
    description:
      '`line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).',
  })
  kind!: OccasionBreakdownKind;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'What the row shows, e.g. «2 × خروف نعيمي» or «التوصيل».',
  })
  label!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 300_000,
    description: 'Its amount, halalas, VAT included.',
  })
  amountHalalas!: number;
}
