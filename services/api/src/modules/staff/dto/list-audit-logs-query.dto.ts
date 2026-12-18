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
export class ListAuditLogsQueryDto extends PageQueryDto {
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
    maxLength: 60,
    example: 'order',
    description: 'Only this kind of thing, 1 to 60 characters.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 60)
  entity?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Only this thing (UUID).',
  })
  @IsOptional()
  @IsUUID()
  entityId?: string;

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
    description: 'To this Riyadh day, included, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  to?: string;
}
