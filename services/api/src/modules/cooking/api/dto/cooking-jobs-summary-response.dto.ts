import { ApiProperty } from '@nestjs/swagger';
import { CookingJobDayCountResponseDto } from './cooking-job-day-count-response.dto';
import { CookingJobKpisResponseDto } from './cooking-job-kpis-response.dto';
import { CookingJobsNoKitchenResponseDto } from './cooking-jobs-no-kitchen-response.dto';

/** The cooking page's header: the day strip, the day's KPIs and the no-kitchen banner. */
export class CookingJobsSummaryResponseDto {
  @ApiProperty({
    type: [CookingJobDayCountResponseDto],
    description:
      'Every day from `from` to `to`, in order, with `count` 0 on days without jobs.',
  })
  days!: CookingJobDayCountResponseDto[];

  @ApiProperty({
    format: 'date',
    example: '2026-12-24',
    description: 'The Riyadh day of `kpis` and `noKitchen`, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: CookingJobKpisResponseDto,
    description: 'The KPI groups of `date`.',
  })
  kpis!: CookingJobKpisResponseDto;

  @ApiProperty({
    type: CookingJobsNoKitchenResponseDto,
    description: 'The jobs of `date` that no kitchen can take now.',
  })
  noKitchen!: CookingJobsNoKitchenResponseDto;
}
