import { ApiProperty } from '@nestjs/swagger';
import { CodOutstandingItemResponseDto } from './cod-outstanding-item-response.dto';
export class CodOutstandingResponseDto {
  @ApiProperty({
    example: 10000,
    type: 'integer',
    minimum: 0,
    description:
      'All delivered COD cash not yet settled, including pending batches; integer halalas.',
  })
  totalHalalas!: number;
  @ApiProperty({
    type: [CodOutstandingItemResponseDto],
    description:
      'Reconciliation report rows from the same snapshot as the total.',
  })
  items!: readonly CodOutstandingItemResponseDto[];
}
