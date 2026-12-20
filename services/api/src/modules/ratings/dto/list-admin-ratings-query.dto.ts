import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';

/** The ratings list of the admin dashboard, filtered. */
export class ListAdminRatingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'Only ratings of this store’s orders (UUID).',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    example: 'true',
    description:
      '`true`: only hidden ratings; `false`: only visible ones. Left out: both.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  hidden?: boolean;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 5,
    example: 2,
    description:
      'Only ratings whose store stars are at most this (finds the low ones).',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  maxStars?: number;
}
