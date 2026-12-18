import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { ADMIN_PERMISSIONS } from '../admin-permissions.constants';
import { trimText } from '@common/dto/trim-text';

/** Changes to a role; the keys not sent stay. Applies to its staff from their next request. */
export class UpdateRoleDto {
  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 60,
    example: 'خدمة العملاء',
    description: 'Its name, 2 to 60 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(2, 60)
  name?: string;

  @ApiPropertyOptional({
    enum: ADMIN_PERMISSIONS,
    enumName: 'AdminPermission',
    isArray: true,
    example: ['orders.view'],
    description: 'What it allows; at least one, no repeats.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(ADMIN_PERMISSIONS, { each: true })
  permissions?: (typeof ADMIN_PERMISSIONS)[number][];
}
