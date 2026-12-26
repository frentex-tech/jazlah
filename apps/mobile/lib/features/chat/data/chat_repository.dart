import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/chat/domain/chat.dart';

/// The longest message or caption the API takes.
const maxChatBody = 2000;

/// CHT-API-1's customer chat (#155, docs/contracts/v11-part4/chat.md). Failures are `ApiError`s.
abstract interface class ChatRepository {
  /// The server's pushes; a broadcast stream.
  Stream<ChatEvent> get events;

  /// Opens (or finds) my conversation about a listing or a buy request.
  Future<Conversation> open(ChatContextType type, String contextId);

  /// The conversations with a message, newest first. With [requestId], those about that buy request, also the ones with
  /// no message yet.
  Future<CatalogPage<Conversation>> conversations({String? requestId, String? cursor});

  Future<Conversation> conversation(String id);

  /// The unread messages of all conversations.
  Future<int> unread();

  /// Newest first; no [cursor] is the latest page.
  Future<CatalogPage<ChatMessage>> messages(String conversationId, {String? cursor});

  /// The messages after [messageId], oldest first; fewer than [limit] means there are no more.
  Future<List<ChatMessage>> messagesAfter(String conversationId, String messageId, {required int limit});

  /// One message, with a fresh image link.
  Future<ChatMessage> message(String conversationId, String messageId);

  /// Uploads [OutboxMessage.photoPath] first. Safe to repeat: the same message id is stored once.
  Future<ChatMessage> send(OutboxMessage message);

  Future<Conversation> markRead(String conversationId, String upToMessageId);

  Future<void> block(String userId);

  Future<void> unblock(String userId);

  /// Reports a listing, a buy request or a conversation (moderation.md §5.1), by the contract's codes.
  Future<void> report({required String targetType, required String targetId, required String reason});
}
