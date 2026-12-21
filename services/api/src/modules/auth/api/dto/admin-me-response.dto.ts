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

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '7d2c4b1e-3f6a-4e8b-9c0d-1a2b3c4d5e6f',
    description:
      'Jazlah’s own store (the platform vendor), whatever the areas: open its products and stories with it. Null before it is created.',
  })
  platformVendorId!: string | null;
}
