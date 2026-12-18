import { ApiProperty } from '@nestjs/swagger';
import { ComplaintResponseDto } from './complaint-response.dto';

/** One page of the customer’s complaints, newest first. */
export class ComplaintPageResponseDto {
  @ApiProperty({
    type: [ComplaintResponseDto],
    description: 'The items on this page.',
  })
  items!: ComplaintResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
