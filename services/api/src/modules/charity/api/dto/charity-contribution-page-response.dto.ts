import { ApiProperty } from '@nestjs/swagger';
import { CharityContributionResponseDto } from './charity-contribution-response.dto';

/** One page of the customer’s contributions, newest first. */
export class CharityContributionPageResponseDto {
  @ApiProperty({
    type: [CharityContributionResponseDto],
    description: 'The contributions on this page.',
  })
  items!: CharityContributionResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
