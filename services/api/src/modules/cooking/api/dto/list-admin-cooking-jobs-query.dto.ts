import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { COOKING_JOB_STATUSES } from '../../domain/cooking-job-lookups.constants';

/** The admin's cooking jobs of one Riyadh day, optionally of one status or kitchen. */
export class ListAdminCookingJobsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-24',
    description:
      'The Riyadh day the jobs are due, `yyyy-MM-dd`; left out: today.',
  })
  @IsOptional()
  @IsCalendarDate()
  date?: string;

  @ApiPropertyOptional({
    enum: COOKING_JOB_STATUSES,
    enumName: 'CookingJobStatus',
    example: 'unassigned',
    description: 'Only jobs in this status; left out: every status.',
  })
  @IsOptional()
  @IsIn(COOKING_JOB_STATUSES)
  status?: (typeof COOKING_JOB_STATUSES)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3c4d5e6f-0000-4000-8000-000000000002',
    description: 'Only the jobs of this kitchen; left out: every kitchen.',
  })
  @IsOptional()
  @IsUUID()
  kitchenId?: string;
}
