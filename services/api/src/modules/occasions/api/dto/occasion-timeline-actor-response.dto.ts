import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_ACTOR_TYPES } from '../../domain/occasion-actor-types.constants';
import type { OccasionActorType } from '../../domain/occasion-actor-type.type';

/** Who did a timeline step. */
export class OccasionTimelineActorResponseDto {
  @ApiProperty({
    enum: OCCASION_ACTOR_TYPES,
    enumName: 'OccasionActorType',
    example: 'customer',
    description: '`customer`, `admin` or `system`.',
  })
  type!: OccasionActorType;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'أبو خالد',
    description:
      'The customer’s or staff member’s name; null for the system or one without a name.',
  })
  name!: string | null;
}
