import { ApiProperty } from '@nestjs/swagger';

/** The role a staff member holds. */
export class StaffRoleResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'The role (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'خدمة العملاء', description: 'Its name.' })
  name!: string;

  @ApiProperty({ example: false, description: 'The owner role.' })
  isOwner!: boolean;
}
