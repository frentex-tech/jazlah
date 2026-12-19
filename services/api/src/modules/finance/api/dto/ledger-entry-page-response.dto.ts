import { ApiProperty } from '@nestjs/swagger';
import { LedgerEntryResponseDto } from './ledger-entry-response.dto';

/** One page of ledger entries. */
export class LedgerEntryPageResponseDto {
  @ApiProperty({
    type: [LedgerEntryResponseDto],
    description: 'The ledger entries on this page.',
  })
  items!: LedgerEntryResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
