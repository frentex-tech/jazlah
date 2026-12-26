import { ApiProperty } from '@nestjs/swagger';
/** The board's first lane across all delivery days. */
export class WaitingOrdersResponseDto {
  @ApiProperty({
    example: 2,
    description: 'Number of new and confirmed orders.',
  })
  count!: number;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: '2026-12-27',
    description:
      'Earliest Riyadh fulfilment date, null when the lane is empty.',
  })
  firstDate!: string | null;
}
