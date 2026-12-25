import { ApiProperty } from '@nestjs/swagger';

/** The feed's city picker (feed.md §4.1, D-3). */
export class FeedCitiesResponseDto {
  @ApiProperty({
    type: [String],
    example: ['الرياض', 'جدة', 'الدمام', 'بريدة', 'الخرج', 'حائل'],
    description:
      'The coverage cities first in their order, then the other cities of live listings and open buy requests by Arabic name.',
  })
  cities!: string[];
}
