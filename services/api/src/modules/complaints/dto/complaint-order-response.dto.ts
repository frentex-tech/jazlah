import { ApiProperty } from '@nestjs/swagger';

/** The order a complaint is about. */
export class ComplaintOrderResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The order (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'JZ-261122', description: 'The order number.' })
  number!: string;

  @ApiProperty({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'The store that fulfilled it (UUID).',
  })
  vendorId!: string;

  @ApiProperty({ example: 'ملحمة النخبة', description: 'Its name.' })
  vendorName!: string;

  @ApiProperty({
    type: 'integer',
    example: 25_000,
    description: 'The order total, in halalas.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 25_000,
    description:
      'What can still be refunded, in halalas: paid minus earlier refunds.',
  })
  refundableHalalas!: number;
}
