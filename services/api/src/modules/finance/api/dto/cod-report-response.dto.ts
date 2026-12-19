import { ApiProperty } from '@nestjs/swagger';

/**
 * Cash on delivery over a range of Riyadh days: what couriers collected, and how much
 * of it the delivery company has settled with Jazlah (DLV-API-1 settlements). Halalas.
 */
export class CodReportResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 37,
    description: 'Cash-on-delivery shipments collected in the range.',
  })
  shipments!: number;

  @ApiProperty({
    type: 'integer',
    example: 1248000,
    description: 'Cash collected by couriers in the range.',
  })
  collectedHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 826500,
    description: 'The part of it in a settled COD settlement.',
  })
  settledHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 421500,
    description: 'The part not settled yet (collected minus settled).',
  })
  pendingHalalas!: number;
}
