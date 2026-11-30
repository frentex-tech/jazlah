import { ApiProperty } from '@nestjs/swagger';
import { StoryResponseDto } from './story-response.dto';

/** One page of stories with their review, newest first. */
export class StoryPageResponseDto {
  @ApiProperty({
    type: [StoryResponseDto],
    description: 'The stories on this page.',
  })
  items!: StoryResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMFQwODowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
