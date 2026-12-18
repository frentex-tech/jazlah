import { ApiProperty } from '@nestjs/swagger';
import { AuditLogEntryResponseDto } from './audit-log-entry-response.dto';

/** One page of the audit log, newest first. */
export class AuditLogPageResponseDto {
  @ApiProperty({
    type: [AuditLogEntryResponseDto],
    description: 'The items on this page.',
  })
  items!: AuditLogEntryResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
