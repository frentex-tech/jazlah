import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { CUSTOMER_ACCOUNT_STATUSES } from '../customer-account-statuses.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';

/** Customers, filtered. */
export class ListAdminCustomersQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: '0500',
    description: 'Part of the name or mobile, 1 to 100 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 100)
  q?: string;

  @ApiPropertyOptional({
    enum: CUSTOMER_ACCOUNT_STATUSES,
    example: 'blocked',
    description: 'Only customers in this status.',
  })
  @IsOptional()
  @IsIn(CUSTOMER_ACCOUNT_STATUSES)
  status?: (typeof CUSTOMER_ACCOUNT_STATUSES)[number];
}
