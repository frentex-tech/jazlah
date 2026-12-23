import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_TIMELINE_KINDS } from '../../domain/occasion-timeline-kinds.constants';
import { AdminOccasionActorResponseDto } from './admin-occasion-actor-response.dto';

/** One status event of a request, oldest first; money movements are in the order’s timeline. */
export class AdminOccasionTimelineEntryResponseDto {
  @ApiProperty({
    enum: OCCASION_TIMELINE_KINDS,
    enumName: 'OccasionTimelineKind',
    example: 'quoted',
    description: 'What happened.',
  })
  kind!: (typeof OCCASION_TIMELINE_KINDS)[number];

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T11:00:00.000Z',
    description: 'When (UTC).',
  })
  at!: string;

  @ApiProperty({ type: AdminOccasionActorResponseDto, description: 'Who.' })
  actor!: AdminOccasionActorResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'شامل الذبح والتقطيع',
    description:
      'A quote note, a change request or a reason; null without one.',
  })
  note!: string | null;
}
