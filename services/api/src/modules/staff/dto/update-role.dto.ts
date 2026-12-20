import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import { LocalizedNameDto } from '@common/dto/localized-name.dto';

/** Changes to a role; the keys not sent stay. Applies to its staff from their next request. The owner role: ROLE_LOCKED. */
export class UpdateRoleDto {
  @ApiPropertyOptional({
    type: LocalizedNameDto,
    description: 'Its name in both languages.',
  })
  @Type(() => LocalizedNameDto)
  @IsOptional()
  @ValidateNested()
  name?: LocalizedNameDto;

  @ApiPropertyOptional({
    enum: ADMIN_PERMISSIONS,
    enumName: 'AdminArea',
    isArray: true,
    example: ['orders', 'customers'],
    description:
      'The areas it allows, no repeats; empty allows nothing (the dashboard fills it in afterwards).',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(ADMIN_PERMISSIONS, { each: true })
  permissions?: (typeof ADMIN_PERMISSIONS)[number][];
}
