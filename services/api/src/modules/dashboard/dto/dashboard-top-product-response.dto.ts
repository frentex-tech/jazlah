import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A best-selling product of the range. */
export class DashboardTopProductResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-000000000001',
    description: 'The product (UUID).',
  })
  productId!: string;

  @ApiProperty({ type: LocalizedTextResponseDto, description: 'Its name.' })
  name!: LocalizedTextResponseDto;

  @ApiProperty({ type: 'integer', example: 42, description: 'Units sold.' })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    example: 840_000,
    description: 'Its sales net of refunds, in halalas.',
  })
  netSalesHalalas!: number;
}
