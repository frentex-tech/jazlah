import { ApiProperty } from '@nestjs/swagger';
import { PublicStoryResponseDto } from './public-story-response.dto';

/** One page of the public feed: approved stories, newest first. */
export class PublicStoryPageResponseDto {
  @ApiProperty({
    type: [PublicStoryResponseDto],
    description: 'The stories on this page.',
  })
  items!: PublicStoryResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMFQwODowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
