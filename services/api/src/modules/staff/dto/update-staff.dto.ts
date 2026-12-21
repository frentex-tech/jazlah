import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

/** Changes to a staff member; the keys not sent stay. Deactivating yourself: STAFF_SELF_CHANGE; changing your own role: STAFF_SELF_ROLE_CHANGE; demoting or deactivating the last active owner: ROLE_LOCKED. */
export class UpdateStaffDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'A new role (UUID); unknown: NOT_FOUND.',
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
