import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';
import { COMPLAINT_PRIORITIES } from '../complaint-priorities.constants';
import { COMPLAINT_STATUSES } from '../complaint-statuses.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';

/** The complaints queue, filtered. */
export class ListAdminComplaintsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: COMPLAINT_STATUSES,
    example: 'pending',
    description: 'Only complaints in this status.',
  })
  @IsOptional()
  @IsIn(COMPLAINT_STATUSES)
  status?: (typeof COMPLAINT_STATUSES)[number];

  @ApiPropertyOptional({
    enum: COMPLAINT_PRIORITIES,
    example: 'urgent',
    description: 'Only complaints with this priority.',
  })
  @IsOptional()
  @IsIn(COMPLAINT_PRIORITIES)
  priority?: (typeof COMPLAINT_PRIORITIES)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'Only complaints about this store’s orders (UUID).',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-01',
    description: 'Sent on or after this Riyadh day, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-31',
    description: 'Sent on or before this Riyadh day, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  to?: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'C-3021',
    description:
      'The complaint or order number, or part of the customer’s name or mobile; 1 to 100 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 100)
  q?: string;
}
