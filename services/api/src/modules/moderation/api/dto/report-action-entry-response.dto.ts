import { ApiProperty } from '@nestjs/swagger';
import { ModerationUserResponseDto } from './moderation-user-response.dto';

/** One step taken on a report (contract §5.4 `actions`). */
export class ReportActionEntryResponseDto {
  @ApiProperty({
    enum: [
      'remove_content',
      'warn',
      'ban',
      'close',
      'dismiss',
      'closed_by_cascade',
    ],
    enumName: 'FeedReportActionEntry',
    example: 'warn',
    description:
      'What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.',
  })
  action!:
    | 'remove_content'
    | 'warn'
    | 'ban'
    | 'close'
    | 'dismiss'
    | 'closed_by_cascade';

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'The note; for `closed_by_cascade`, the action that caused it (`ban #2050`, `remove`).',
  })
  note!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-11-11T07:00:00.000Z',
    description: 'When (UTC).',
  })
  at!: string;

  @ApiProperty({
    type: ModerationUserResponseDto,
    nullable: true,
    description: 'The staff member; null for `closed_by_cascade`.',
  })
  by!: ModerationUserResponseDto | null;
}
