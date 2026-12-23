import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_ACTOR_TYPES } from '../../domain/occasion-actor-types.constants';

/** Who wrote a timeline row. */
export class AdminOccasionActorResponseDto {
  @ApiProperty({
    enum: OCCASION_ACTOR_TYPES,
    enumName: 'OccasionActorType',
    example: 'admin',
    description: 'The customer, an admin, or the system.',
  })
  type!: (typeof OCCASION_ACTOR_TYPES)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'سارة',
    description: 'Their name; null for the system or when unknown.',
  })
  name!: string | null;
}
