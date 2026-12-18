import { ApiProperty } from '@nestjs/swagger';
import { StaffRoleResponseDto } from './staff-role-response.dto';

/** A staff member of the admin dashboard. */
export class StaffResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description: 'The user (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'سارة', description: 'Their name.' })
  name!: string;

  @ApiProperty({
    example: '+9665******01',
    description: 'Their mobile, masked.',
  })
  phone!: string;

  @ApiProperty({
    type: StaffRoleResponseDto,
    description: 'The role they hold.',
  })
  role!: StaffRoleResponseDto;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T09:00:00.000Z',
    description:
      'Their last sign-in to the admin dashboard (UTC); null if never.',
  })
  lastSignInAt!: Date | null;

  @ApiProperty({
    example: true,
    description: 'False: signing in is refused and their sessions have ended.',
  })
  isActive!: boolean;
}
