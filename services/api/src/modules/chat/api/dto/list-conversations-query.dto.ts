import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';

/** The conversations list, or with `contextType` and `contextId` (both or neither) one context's (#998). */
export class ListConversationsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: ['feed_listing', 'feed_buy_request'],
    enumName: 'ConversationContextType',
    example: 'feed_buy_request',
    description:
      'With `contextId`: only the caller’s conversations on this listing or buy request, empty ones included, newest first. Without `contextId` it is VALIDATION_FAILED on `contextId`.',
  })
  @ValidateIf(
    (query: ListConversationsQueryDto) =>
      query.contextId !== undefined || query.contextType !== undefined,
  )
  @IsIn(['feed_listing', 'feed_buy_request'])
  contextType?: 'feed_listing' | 'feed_buy_request';

  @ApiPropertyOptional({
    format: 'uuid',
    example: '2a7d4b8e-1f3c-4a9b-8e2d-5c6f7a8b9c0d',
    description:
      'The listing’s or buy request’s id; only with `contextType` (else VALIDATION_FAILED on `contextType`).',
  })
  @ValidateIf(
    (query: ListConversationsQueryDto) =>
      query.contextId !== undefined || query.contextType !== undefined,
  )
  @IsUUID()
  contextId?: string;
}
