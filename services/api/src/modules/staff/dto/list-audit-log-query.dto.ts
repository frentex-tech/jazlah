import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';

/** The audit log, filtered. */
export class ListAuditLogQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description: 'Only this user’s actions (UUID).',
  })
  @IsOptional()
  @IsUUID()
  actorId?: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'orders.order.cancelled',
    description: 'Only this action, 1 to 100 characters.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 100)
  action?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-01',
    description: 'From this Riyadh day, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-31',
    description:
      'To this Riyadh day, included, `yyyy-MM-dd`. VALIDATION_FAILED on `to` (`afterFrom`) when it is before `from`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  to?: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'JZ-2611',
    description:
      'Part of the entry number, the actor’s name or the entity’s label; 1 to 100 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 100)
  q?: string;
}
