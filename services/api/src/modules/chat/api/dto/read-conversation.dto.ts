import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

/** Mark read up to a message (chat.md §5.8). */
export class ReadConversationDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
    description:
      'Every message of the other user at or before this one becomes read. Not in this conversation: VALIDATION_FAILED.',
  })
  @IsUUID()
  upToMessageId!: string;
}
