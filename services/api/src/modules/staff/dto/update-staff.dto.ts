import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** Changes to a staff member; the keys not sent stay. The last active owner cannot be demoted or deactivated (ROLE_LOCKED). */
export class UpdateStaffDto {
  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 80,
    example: 'سارة',
    description: 'Their name, 2 to 80 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'A new role (UUID).',
  })
  @IsOptional()
  @IsUUID()
  roleId?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'False: refuse sign-in and end their sessions now.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
