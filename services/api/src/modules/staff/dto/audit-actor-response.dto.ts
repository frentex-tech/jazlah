import { ApiProperty } from '@nestjs/swagger';

/** Who did an audited action. */
export class AuditActorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description: 'The user (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'سارة',
    description:
      'Their staff name, else their phone (an admin added outside the staff page); null for a deleted account.',
  })
  name!: string | null;
}
