import { ApiProperty } from '@nestjs/swagger';
import { POINTS_BONUS_ACTIONS } from '../../domain/points-bonus-actions.constants';

/** One action that earns bonus points, and how many. */
export class PointsBonusActionResponseDto {
  @ApiProperty({
    enum: POINTS_BONUS_ACTIONS,
    example: 'story_published',
    description: 'The action.',
  })
  action!: (typeof POINTS_BONUS_ACTIONS)[number];

  @ApiProperty({
    type: 'integer',
    example: 50,
    description: 'The points it earns; 0 when the admin turned it off.',
  })
  points!: number;
}
