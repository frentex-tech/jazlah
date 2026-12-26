import { Injectable } from '@nestjs/common';
import type {
  ConversationOpener,
  OpenConversationInput,
} from '@common/conversation-context/conversation-opener.port';
import { OpenConversationUseCase } from '../application/open-conversation.use-case';
import type { ConversationResponseDto } from './dto/conversation-response.dto';
import { toConversationResponse } from './to-conversation-response';

/**
 * `ConversationOpener` (feed's respond, chat.md §4): the open use case answered as
 * `POST /v1/customer/conversations` answers, so feed never imports chat. In api/ because
 * it answers the HTTP body.
 */
@Injectable()
export class ChatConversationOpener implements ConversationOpener {
  constructor(private readonly openConversation: OpenConversationUseCase) {}

  async open(input: OpenConversationInput): Promise<ConversationResponseDto> {
    return toConversationResponse(await this.openConversation.execute(input));
  }
}
