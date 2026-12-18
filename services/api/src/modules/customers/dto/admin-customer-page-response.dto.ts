import { ApiProperty } from '@nestjs/swagger';
import { AdminCustomerSummaryResponseDto } from './admin-customer-summary-response.dto';

/** One page of customers, newest first. */
export class AdminCustomerPageResponseDto {
  @ApiProperty({
    type: [AdminCustomerSummaryResponseDto],
    description: 'The items on this page.',
  })
  items!: AdminCustomerSummaryResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
