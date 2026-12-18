import { ApiProperty } from '@nestjs/swagger';
import { StaffResponseDto } from './staff-response.dto';

/** One page of staff, newest first. */
export class StaffPageResponseDto {
  @ApiProperty({
    type: [StaffResponseDto],
    description: 'The items on this page.',
  })
  items!: StaffResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
