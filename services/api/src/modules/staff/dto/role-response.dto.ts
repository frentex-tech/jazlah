import { ApiProperty } from '@nestjs/swagger';
import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A staff role and the areas it allows. */
export class RoleResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'The role (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name in both languages.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    example: false,
    description: 'The owner role: every area; cannot be changed (ROLE_LOCKED).',
  })
  isOwner!: boolean;

  @ApiProperty({
    enum: ADMIN_PERMISSIONS,
    enumName: 'AdminArea',
    isArray: true,
    example: ['orders', 'customers'],
    description: 'The areas it allows.',
  })
  permissions!: (typeof ADMIN_PERMISSIONS)[number][];

  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'How many staff hold it.',
  })
  staffCount!: number;
}
