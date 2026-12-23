import { ApiProperty } from '@nestjs/swagger';
import { OccasionListItemResponseDto } from './occasion-list-item-response.dto';

/** One page of the customer’s requests, newest first. */
export class OccasionPageResponseDto {
  @ApiProperty({
    type: [OccasionListItemResponseDto],
    description: 'The requests on this page.',
  })
  items!: OccasionListItemResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNy0wMS0wNFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
