import { ApiProperty } from '@nestjs/swagger';
import { STORY_MODERATION_MODES } from '../../domain/story-moderation-modes.constants';

/** The stories rules. */
export class StorySettingsResponseDto {
  @ApiProperty({
    enum: STORY_MODERATION_MODES,
    enumName: 'StoryModeration',
    example: 'pre',
    description:
      '`pre`: a new story waits for an admin before it shows (tell the author it is under review). `post`: it shows at once and an admin may hide it later. Jazlah’s own stories always show at once.',
  })
  moderation!: (typeof STORY_MODERATION_MODES)[number];

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 168,
    example: 24,
    description: 'How many hours a story shows once published.',
  })
  visibilityHours!: number;
}
