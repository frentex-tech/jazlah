import { ApiProperty } from '@nestjs/swagger';
import { KitchenJobResponseDto } from './kitchen-job-response.dto';

/** One page of the kitchen's finished jobs, newest first. */
export class KitchenJobPageResponseDto {
  @ApiProperty({
    type: [KitchenJobResponseDto],
    description: 'The jobs of this page, newest first; empty when none.',
  })
  items!: KitchenJobResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Send as `cursor` for the next page; null on the last page.',
    example: null,
  })
  nextCursor!: string | null;
}
