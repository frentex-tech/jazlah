# Registry: Chat

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`. Contract: `docs/contracts/v11-part4/chat.md`.

- **Conversation context port** — `src/common/conversation-context/conversation-context.port.ts` — `ConversationContextResolver` (`CONVERSATION_CONTEXT_RESOLVER`): feed provides it, chat asks it who the other participant is and reads the context cards.
- **User block reader** — `src/common/conversation-context/user-block-reader.port.ts` — `UserBlockReader` (`USER_BLOCK_READER`): chat provides it, feed reads the block direction for its details.
- **Conversation count reader** — `src/common/conversation-context/conversation-count-reader.port.ts` — `ConversationCountReader` (`CONVERSATION_COUNT_READER`): chat provides it, feed reads «N محادثات».
- **Conversation opener** — `src/common/conversation-context/conversation-opener.port.ts` — `ConversationOpener` (`CONVERSATION_OPENER`): chat provides it, feed's respond opens a conversation without importing chat.
