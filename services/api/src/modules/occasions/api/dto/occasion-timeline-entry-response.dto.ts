import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_TIMELINE_KINDS } from '../../domain/occasion-timeline-kinds.constants';
import type { OccasionTimelineKind } from '../../domain/occasion-timeline-kind.type';
import { OccasionTimelineActorResponseDto } from './occasion-timeline-actor-response.dto';

/** One step of «سجل الطلب», oldest first: status events only, no amounts. */
export class OccasionTimelineEntryResponseDto {
  @ApiProperty({
    enum: OCCASION_TIMELINE_KINDS,
    enumName: 'OccasionTimelineKind',
    example: 'created',
    description: 'What happened.',
  })
  kind!: OccasionTimelineKind;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T09:00:00.000Z',
    description: 'When (UTC).',
  })
  at!: string;

  @ApiProperty({
    type: OccasionTimelineActorResponseDto,
    description: 'Who did it.',
  })
  actor!: OccasionTimelineActorResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'The note given with it (a change request, a quote note, a reason); null when none.',
  })
  note!: string | null;
}
