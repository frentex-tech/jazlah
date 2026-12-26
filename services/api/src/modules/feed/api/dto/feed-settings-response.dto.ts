import { ApiProperty } from '@nestjs/swagger';

/** The feed rules (feed.md §6). */
export class FeedSettingsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 30,
    description: 'Life of a new or renewed listing, in days.',
  })
  listingDays!: number;

  @ApiProperty({
    type: 'integer',
    example: 48,
    description:
      'The expiring-soon push goes this many hours before a listing ends.',
  })
  expiringSoonHours!: number;

  @ApiProperty({
    type: 'integer',
    example: 14,
    description: 'The longest life of a buy request, in days.',
  })
  buyRequestDays!: number;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Active plus paused listings a seller may have.',
  })
  maxActiveListings!: number;
}
