import { ApiProperty } from '@nestjs/swagger';
import { AuditActorResponseDto } from './audit-actor-response.dto';
import { AuditEntityResponseDto } from './audit-entity-response.dto';

/** One audited action. */
export class AuditLogEntryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2c3d4e5f-0000-4000-8000-000000000001',
    description: 'The entry (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'A-10342',
    description: 'Its number, for reference.',
  })
  number!: string;

  @ApiProperty({
    type: AuditActorResponseDto,
    nullable: true,
    description: 'Who did it; null for the system (a job, a webhook).',
  })
  actor!: AuditActorResponseDto | null;

  @ApiProperty({
    example: 'orders.order.cancelled',
    description: 'What happened, `domain.entity.action`.',
  })
  action!: string;

  @ApiProperty({
    type: AuditEntityResponseDto,
    description: 'What it was done to.',
  })
  entity!: AuditEntityResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '203.0.113.7',
    description:
      'The address the request came from; null for the system and for entries made before it was recorded.',
  })
  ip!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When (UTC).',
  })
  at!: Date;
}
