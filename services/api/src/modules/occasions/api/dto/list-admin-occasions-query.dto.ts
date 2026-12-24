import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';
import { OCCASION_REQUEST_STATUSES } from '../../domain/occasion-request-statuses.constants';

/** The admin occasions queue: one status, a search and event days. */
export class ListAdminOccasionsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: OCCASION_REQUEST_STATUSES,
    enumName: 'OccasionRequestStatus',
    example: 'needs_quote',
    description:
      'Only this status, newest first; omit for all, `needs_quote` first.',
  })
  @IsOptional()
  @IsIn(OCCASION_REQUEST_STATUSES)
  status?: (typeof OCCASION_REQUEST_STATUSES)[number];

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'OC-1043',
    description:
      'A request number, or part of the customer’s name or mobile; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2027-01-01',
    description: 'Event days from this one (Riyadh, included).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2027-01-31',
    description: 'Event days up to this one (Riyadh, included).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  to?: string;

  @ApiPropertyOptional({
    example: false,
    description:
      'Only requests whose balance is past due: `deposit_paid`, marked overdue at `balanceDueAt`.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  balanceOverdue?: boolean;
}
