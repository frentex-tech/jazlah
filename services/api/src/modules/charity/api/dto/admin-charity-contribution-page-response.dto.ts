import { ApiProperty } from '@nestjs/swagger';
import { AdminCharityContributionResponseDto } from './admin-charity-contribution-response.dto';

/** One page of a sacrifice’s contributions, newest first. */
export class AdminCharityContributionPageResponseDto {
  @ApiProperty({
    type: [AdminCharityContributionResponseDto],
    description: 'The contributions on this page.',
  })
  items!: AdminCharityContributionResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
