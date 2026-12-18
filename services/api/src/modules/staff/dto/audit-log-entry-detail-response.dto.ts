import { ApiProperty } from '@nestjs/swagger';
import { AuditChangeResponseDto } from './audit-change-response.dto';
import { AuditLogEntryResponseDto } from './audit-log-entry-response.dto';

/** One audited action with what changed. */
export class AuditLogEntryDetailResponseDto extends AuditLogEntryResponseDto {
  @ApiProperty({
    type: [AuditChangeResponseDto],
    nullable: true,
    example: null,
    description:
      'The fields before; null when the entry has no snapshot (older entries).',
  })
  before!: AuditChangeResponseDto[] | null;

  @ApiProperty({
    type: [AuditChangeResponseDto],
    nullable: true,
    example: null,
    description: 'The fields after; null when the entry has no snapshot.',
  })
  after!: AuditChangeResponseDto[] | null;
}
