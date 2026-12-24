import { ApiProperty } from '@nestjs/swagger';

/** How many of the listed jobs are in each board column. */
export class KitchenJobCountsResponseDto {
  @ApiProperty({ type: 'integer', example: 3, description: 'Column «جديد».' })
  new!: number;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description: 'Column «قيد الطبخ».',
  })
  cooking!: number;

  @ApiProperty({ type: 'integer', example: 1, description: 'Column «جاهز».' })
  ready!: number;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Column «تم التسليم».',
  })
  handedOver!: number;
}
