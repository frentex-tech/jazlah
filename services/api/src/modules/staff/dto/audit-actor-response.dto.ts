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
    description: 'Their name; null if not set.',
  })
  name!: string | null;
}
