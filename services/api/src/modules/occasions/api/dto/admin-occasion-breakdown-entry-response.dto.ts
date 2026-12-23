import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { OCCASION_BREAKDOWN_KINDS } from '../../domain/occasion-breakdown-kinds.constants';

/** One row of a request’s price breakdown; `vat` is informational, the total is the sum of the others. */
export class AdminOccasionBreakdownEntryResponseDto {
  @ApiProperty({
    enum: OCCASION_BREAKDOWN_KINDS,
    enumName: 'OccasionBreakdownKind',
    example: 'line',
    description: 'What the row is.',
  })
  kind!: (typeof OCCASION_BREAKDOWN_KINDS)[number];

  @ApiProperty({ type: LocalizedTextResponseDto, description: 'What to show.' })
  label!: LocalizedTextResponseDto;

  @ApiProperty({ type: 'integer', example: 944000, description: 'In halalas.' })
  amountHalalas!: number;
}
