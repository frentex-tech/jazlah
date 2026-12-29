import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';

/** The query of the admin visit vendors list (§5.4). */
export class ListAdminVisitVendorsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: ['true', 'false'],
    example: 'true',
    description:
      'Only vendors with visits on (`true`) or off (`false`); left out, every vendor.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  visitsEnabled?: boolean;
}
