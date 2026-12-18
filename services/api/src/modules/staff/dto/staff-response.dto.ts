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
    example: '+966500000001',
    description: 'Their mobile, E.164; they sign in with it (OTP).',
  })
  phone!: string;

  @ApiProperty({
    type: StaffRoleResponseDto,
    description: 'The role they hold.',
  })
  role!: StaffRoleResponseDto;

  @ApiProperty({
    example: true,
    description: 'False: signing in is refused and their sessions end.',
  })
  isActive!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T09:00:00.000Z',
    description: 'Their last sign-in (UTC); null if never.',
  })
  lastSignInAt!: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When they were added (UTC).',
  })
  createdAt!: Date;
}
