import { ApiProperty } from '@nestjs/swagger';
import { AdminComplaintResponseDto } from './admin-complaint-response.dto';

/** One page of complaints, newest first. */
export class AdminComplaintPageResponseDto {
  @ApiProperty({
    type: [AdminComplaintResponseDto],
    description: 'The items on this page.',
  })
  items!: AdminComplaintResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
