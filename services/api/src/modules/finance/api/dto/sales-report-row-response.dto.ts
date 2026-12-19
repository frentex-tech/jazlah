import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** One row of the sales report: a Riyadh day or a store. Halalas. */
export class SalesReportRowResponseDto {
  @ApiProperty({
    example: '2026-12-11',
    description: 'The Riyadh day (`yyyy-MM-dd`), or the store’s id.',
  })
  key!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description: 'The store’s name for a store row; null for a day.',
  })
  vendorName!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: 'integer',
    example: 42,
    description: 'Orders delivered or collected.',
  })
  orders!: number;

  @ApiProperty({
    type: 'integer',
    example: 4100000,
    description: 'Sales net of VAT, minus refunds after delivery.',
  })
  salesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 492000,
    description: 'Jazlah’s commission, net of reversals.',
  })
  commissionHalalas!: number;
}
