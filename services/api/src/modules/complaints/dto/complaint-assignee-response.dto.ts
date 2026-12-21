import { ApiProperty } from '@nestjs/swagger';

/** The staff member handling a complaint, or one who can (the assignee picker). */
export class ComplaintAssigneeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description: 'The staff user (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'سارة',
    description:
      'Their staff name, else their phone (an admin added outside the staff page); empty for a deleted account.',
  })
  name!: string;
}
