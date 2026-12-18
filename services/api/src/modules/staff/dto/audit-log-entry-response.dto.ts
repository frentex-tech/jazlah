import { ApiProperty } from '@nestjs/swagger';

/** One audited action. */
export class AuditLogEntryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2c3d4e5f-0000-4000-8000-000000000001',
    description: 'The entry (UUID).',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    nullable: true,
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description: 'Who acted (UUID); null for the system.',
  })
  actorId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'سارة',
    description: 'Their name; null for the system or a user without one.',
  })
  actorName!: string | null;

  @ApiProperty({
    example: 'settings.features.updated',
    description: 'What happened, `domain.entity.action`.',
  })
  action!: string;

  @ApiProperty({
    example: 'operations_settings',
    description: 'The kind of thing acted on.',
  })
  entity!: string;

  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Which one (UUID).',
  })
  entityId!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    example: { wallet: 'true' },
    description:
      'Extra facts about the action, each value as text (`"true"`, `"5000"`).',
  })
  metadata!: Record<string, string>;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When (UTC).',
  })
  createdAt!: Date;
}
