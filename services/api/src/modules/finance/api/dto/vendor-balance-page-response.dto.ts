import { ApiProperty } from '@nestjs/swagger';
import { VendorBalanceResponseDto } from './vendor-balance-response.dto';

/** One page of vendor balances. */
export class VendorBalancePageResponseDto {
  @ApiProperty({
    type: [VendorBalanceResponseDto],
    description: 'The vendor balances on this page.',
  })
  items!: VendorBalanceResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
