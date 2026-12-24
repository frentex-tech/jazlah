import { ApiProperty } from '@nestjs/swagger';
import { AdminCookingJobResponseDto } from './admin-cooking-job-response.dto';

/** One page of a day's cooking jobs, by `dueAt` then id. */
export class AdminCookingJobPageResponseDto {
  @ApiProperty({
    type: [AdminCookingJobResponseDto],
    description: 'The jobs of this page, by `dueAt` then id; empty when none.',
  })
  items!: AdminCookingJobResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Send as `cursor` for the next page; null on the last page.',
    example: null,
  })
  nextCursor!: string | null;
}
