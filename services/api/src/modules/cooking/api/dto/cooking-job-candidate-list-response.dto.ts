import { ApiProperty } from '@nestjs/swagger';
import { CookingJobCandidateResponseDto } from './cooking-job-candidate-response.dto';

/** Every active or paused kitchen for a job's picker, not paged. */
export class CookingJobCandidateListResponseDto {
  @ApiProperty({
    type: [CookingJobCandidateResponseDto],
    description:
      'Every active or paused kitchen: available ones first, then by distance.',
  })
  items!: CookingJobCandidateResponseDto[];
}
