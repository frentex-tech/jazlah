import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { STORY_MODERATION_MODES } from '../../domain/story-moderation-modes.constants';

/** The stories rules to save; each applies to stories published from now. */
export class UpdateStorySettingsDto {
  @ApiProperty({
    enum: STORY_MODERATION_MODES,
    enumName: 'StoryModeration',
    example: 'pre',
    description: '`pre` (review before showing) or `post` (show at once).',
  })
  @IsIn(STORY_MODERATION_MODES)
  moderation!: (typeof STORY_MODERATION_MODES)[number];

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 168,
    example: 24,
    description:
      'Hours a story shows once published, 1 to 168. Stories already published keep their expiry.',
  })
  @IsInt()
  @Min(1)
  @Max(168)
  visibilityHours!: number;
}
