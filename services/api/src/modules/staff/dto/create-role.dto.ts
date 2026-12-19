import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsIn,
  ValidateNested,
} from 'class-validator';
import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import { LocalizedNameDto } from '@common/dto/localized-name.dto';

/** A new staff role. */
export class CreateRoleDto {
  @ApiProperty({
    type: LocalizedNameDto,
    description: 'Its name in both languages.',
  })
  @Type(() => LocalizedNameDto)
  @IsDefined()
  @ValidateNested()
  name!: LocalizedNameDto;

  @ApiProperty({
    enum: ADMIN_PERMISSIONS,
    enumName: 'AdminArea',
    isArray: true,
    example: ['orders', 'customers'],
    description: 'The areas it allows; at least one, no repeats.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(ADMIN_PERMISSIONS, { each: true })
  permissions!: (typeof ADMIN_PERMISSIONS)[number][];
}
