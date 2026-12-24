import { ApiProperty } from '@nestjs/swagger';
import { KitchenJobCountsResponseDto } from './kitchen-job-counts-response.dto';
import { KitchenJobResponseDto } from './kitchen-job-response.dto';

/** The kitchen board: the kitchen's jobs of the days, not paged. */
export class KitchenJobListResponseDto {
  @ApiProperty({
    type: [KitchenJobResponseDto],
    description:
      'The kitchen’s jobs due in the days that are not cancelled, by `dueAt`; empty when none.',
  })
  items!: KitchenJobResponseDto[];

  @ApiProperty({
    type: KitchenJobCountsResponseDto,
    description: 'How many of `items` are in each column.',
  })
  counts!: KitchenJobCountsResponseDto;
}
