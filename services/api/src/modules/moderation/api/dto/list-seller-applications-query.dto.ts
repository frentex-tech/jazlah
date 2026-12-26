import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';
import type { SellerApplicationStatus } from '../../domain/seller-application-status.type';

/** The admin seller applications: one status and a search (contract §5.2). */
export class ListSellerApplicationsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: ['pending', 'approved', 'rejected'],
    enumName: 'FeedSellerApplicationStatus',
    example: 'pending',
    description:
      'Only this status, newest first; omit for all, `pending` first (oldest first).',
  })
  @IsOptional()
  @IsIn(['pending', 'approved', 'rejected'])
  status?: SellerApplicationStatus;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'الواحة',
    description:
      'Part of the applicant’s name, mobile number or business name; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q?: string;
}
