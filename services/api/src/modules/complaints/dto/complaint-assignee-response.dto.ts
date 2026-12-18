import { ApiProperty } from '@nestjs/swagger';

/** The staff member handling a complaint. */
export class ComplaintAssigneeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description: 'The staff user (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'سارة', description: 'Their name.' })
  name!: string;
}
