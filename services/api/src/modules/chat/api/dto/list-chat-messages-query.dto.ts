import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';

/** Back-scroll (`cursor`, `limit`) or resync (`after`, `limit`), never both (chat.md §5.5). */
export class ListChatMessagesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
    description:
      'Resync: the messages strictly after this one, oldest first, up to `limit`; call again with the last id while a page is full. A message not in this conversation, or `after` with `cursor`, is VALIDATION_FAILED on `after`.',
  })
  @IsOptional()
  @IsUUID()
  after?: string;
}
