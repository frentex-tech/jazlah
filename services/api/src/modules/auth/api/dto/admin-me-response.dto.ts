import { ApiProperty } from '@nestjs/swagger';
import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import { PrincipalResponseDto } from './principal-response.dto';

/** The signed-in admin, with what they may open. */
export class AdminMeResponseDto extends PrincipalResponseDto {
  @ApiProperty({
    example: true,
    description: 'An owner: every area, and staff management.',
  })
  isOwner!: boolean;

  @ApiProperty({
    enum: ADMIN_PERMISSIONS,
    enumName: 'AdminArea',
    isArray: true,
    example: ['orders', 'customers'],
    description:
      'The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.',
  })
  permissions!: (typeof ADMIN_PERMISSIONS)[number][];
}
