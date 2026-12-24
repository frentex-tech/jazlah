import { ApiProperty } from '@nestjs/swagger';

/** The cooking page's KPI groups of one day (contract kitchens.md §3.2). */
export class CookingJobKpisResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'Jobs `unassigned` (بانتظار الإسناد).',
  })
  unassigned!: number;

  @ApiProperty({
    type: 'integer',
    example: 5,
    description: 'Jobs `assigned` or `meat_preparing`.',
  })
  meatPreparing!: number;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Jobs `meat_sent`, `received` or `cooking`.',
  })
  atKitchen!: number;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description: 'Jobs `ready`.',
  })
  readyForPickup!: number;
}
