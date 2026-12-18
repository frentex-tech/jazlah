import { ApiProperty } from '@nestjs/swagger';
import { ADMIN_PERMISSIONS } from '../admin-permissions.constants';

/** A staff role and what it allows. */
export class RoleResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'The role (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'خدمة العملاء', description: 'Its name.' })
  name!: string;

  @ApiProperty({
    enum: ADMIN_PERMISSIONS,
    enumName: 'AdminPermission',
    isArray: true,
    example: ['orders.view', 'customers.view'],
    description: 'What it allows.',
  })
  permissions!: (typeof ADMIN_PERMISSIONS)[number][];

  @ApiProperty({
    example: false,
    description:
      'The owner role: every permission, cannot be changed or deleted (ROLE_LOCKED).',
  })
  isOwner!: boolean;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'How many staff hold it.',
  })
  staffCount!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: Date;
}
