# Registry: Chat

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`. Contract: `docs/contracts/v11-part4/chat.md`.

- **Conversation context port** — `src/common/conversation-context/conversation-context.port.ts` — `ConversationContextResolver` (`CONVERSATION_CONTEXT_RESOLVER`): feed provides it, chat asks it who the other participant is, reads the context cards, and tells it (optional `opened`) about a conversation it created.
- **User block reader** — `src/common/conversation-context/user-block-reader.port.ts` — `UserBlockReader` (`USER_BLOCK_READER`): chat provides it, feed reads the block direction for its details.
- **Conversation count reader** — `src/common/conversation-context/conversation-count-reader.port.ts` — `ConversationCountReader` (`CONVERSATION_COUNT_READER`): chat provides it, feed reads «N محادثات».
- **Conversation opener** — `src/common/conversation-context/conversation-opener.port.ts` — `ConversationOpener` (`CONVERSATION_OPENER`): chat provides it, feed's respond opens a conversation without importing chat.
- **ChatModule** — `src/modules/chat/chat.module.ts` — four layers, global: the customer chat routes (`api/controllers/customer.controller.ts`, flag `chat`), binds USER_BLOCK_READER, CONVERSATION_COUNT_READER and CONVERSATION_OPENER (`api/chat-conversation-opener.ts`), queue `chat-push`.
- **OpenConversationUseCase** — `src/modules/chat/application/open-conversation.use-case.ts` — open or return a conversation (chat.md §5.1), as a `ConversationView` (`application/conversation-view.type.ts`); `ConversationResponseDto` (`src/modules/chat/api/dto/conversation-response.dto.ts`) is its JSON.
- **Moderation reads** — `src/modules/chat/application/find-moderated-conversation.use-case.ts`, `src/modules/chat/application/read-conversation-transcript.use-case.ts` — for #150: a conversation's participants and context, and its transcript (oldest first, up to `until`, signed images); types `moderated-conversation.type.ts`, `moderated-participant.type.ts`, `transcript-message.type.ts`, `transcript-image.type.ts`, `transcript-query.type.ts`.
- **assertCanChat** — `src/modules/chat/application/assert-can-chat.ts` — the account hook open and send call; #150 adds FEED_BANNED.
- **Chat push** — `src/modules/chat/chat-push.processor.ts` — `SendChatPushUseCase`: a message's push when the recipient has no socket (`REALTIME_PRESENCE`), texts `domain/chat-push-texts.constants.ts`, built by `domain/chat-push-content-of.ts`.
- **Chat test kit** — `src/modules/chat/application/chat-test-kit.fake.ts` — every chat use case on the fakes in `domain/fakes/` (unit tests only).
