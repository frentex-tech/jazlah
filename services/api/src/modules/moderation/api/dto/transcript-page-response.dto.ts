import { ApiProperty } from '@nestjs/swagger';
import { ModerationUserResponseDto } from './moderation-user-response.dto';
import { TranscriptMessageResponseDto } from './transcript-message-response.dto';

/** One page of a reported conversation's messages up to the report, oldest first (contract §5.4). */
export class TranscriptPageResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
    description: 'The conversation (UUID).',
  })
  conversationId!: string;

  @ApiProperty({
    type: [ModerationUserResponseDto],
    description: 'Its two participants, buyer first.',
  })
  participants!: ModerationUserResponseDto[];

  @ApiProperty({
    type: [TranscriptMessageResponseDto],
    description: 'The messages on this page, oldest first.',
  })
  items!: TranscriptMessageResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
