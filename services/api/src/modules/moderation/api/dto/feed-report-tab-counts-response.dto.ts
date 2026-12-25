import { ApiProperty } from '@nestjs/swagger';

/** Reports of one target type per tab (contract §5.4). */
export class FeedReportTabCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 6,
    description: 'Open reports «جديدة».',
  })
  open!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Reports in review «قيد المعالجة».',
  })
  in_review!: number;

  @ApiProperty({
    type: 'integer',
    example: 40,
    description: 'Closed reports «مغلقة»: `actioned` and `dismissed`.',
  })
  closed!: number;
}
