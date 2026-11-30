import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A store among the best sellers of the window. */
export class DashboardTopVendorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The store (UUID).',
  })
  vendorId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store’s name now.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 1842000,
    description:
      'Its sales over the window, in halalas: totals of its orders placed in the window, not cancelled, returned or unpaid.',
  })
  salesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 41,
    description: 'The orders those sales come from.',
  })
  orders!: number;
}
