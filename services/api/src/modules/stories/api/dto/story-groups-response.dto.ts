import { ApiProperty } from '@nestjs/swagger';
import { StoryGroupResponseDto } from './story-group-response.dto';

/** The stories bar: every author with live stories. */
export class StoryGroupsResponseDto {
  @ApiProperty({
    type: [StoryGroupResponseDto],
    description:
      'Jazlah first, then the authors by their newest story, newest first. Only live stories (approved and not expired); vendors’ and Jazlah’s only while `features.vendorStories` is on.',
  })
  items!: StoryGroupResponseDto[];
}
