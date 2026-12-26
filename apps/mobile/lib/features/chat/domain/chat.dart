/// In-app chat (CHT-MOB-1 #156), the app's models of docs/contracts/v11-part4/chat.md.
library;

import 'package:jazlah/core/errors/api_error.dart';

enum ChatContextType {
  listing('feed_listing'),
  buyRequest('feed_buy_request');

  const ChatContextType(this.code);
  final String code;
}

/// What the conversation is about, read fresh on every read (§3.1).
class ChatContext {
  const ChatContext({
    required this.type,
    required this.id,
    required this.available,
    this.title,
    this.typeName,
    this.quantity,
    this.imageUrl,
    this.priceHalalas,
    this.unit,
    this.unitWeightKg,
  });

  final ChatContextType type;
  final String id;

  /// The listing's title as the seller wrote it; null for a buy request (built from [quantity], [unit], [typeName])
  /// and for a deleted context.
  final String? title;

  /// The feed type's name by language code.
  final Map<String, String>? typeName;
  final int? quantity;
  final String? imageUrl;
  final bool available;
  final int? priceHalalas;

  /// `bale` | `ton` | `kg` | `bag`.
  final String? unit;
  final int? unitWeightKg;
}

/// Why the conversation takes no messages (§2.1).
enum ChatReadOnly {
  blockedByMe('blocked_by_me'),
  blockedMe('blocked_me'),
  counterpartDeactivated('counterpart_deactivated'),
  contextUnavailable('context_unavailable'),

  /// A reason this version doesn't know.
  other('');

  const ChatReadOnly(this.code);
  final String code;
}

enum ChatMessageType { text, image }

class ChatLastMessage {
  const ChatLastMessage({required this.id, required this.type, required this.sentByMe, required this.at, this.body});

  final String id;
  final ChatMessageType type;
  final String? body;
  final bool sentByMe;
  final DateTime at;
}

class Conversation {
  const Conversation({
    required this.id,
    required this.context,
    required this.counterpartId,
    required this.unreadCount,
    required this.blockedByMe,
    required this.canSend,
    required this.lastMessageAt,
    this.counterpartName,
    this.lastMessage,
    this.counterpartReadUpTo,
    this.readOnly,
  });

  final String id;
  final ChatContext context;
  final String counterpartId;

  /// Null shows «مستخدم جزلة».
  final String? counterpartName;
  final ChatLastMessage? lastMessage;
  final int unreadCount;

  /// My newest message the other user has read.
  final String? counterpartReadUpTo;
  final bool blockedByMe;
  final bool canSend;

  /// Set exactly when [canSend] is false.
  final ChatReadOnly? readOnly;
  final DateTime lastMessageAt;
}

/// A private image: [url] is signed and stops working after minutes (§8); a failed load asks for a fresh one.
class ChatImage {
  const ChatImage({required this.url});

  final String url;
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.conversationId,
    required this.clientMessageId,
    required this.sentByMe,
    required this.type,
    required this.createdAt,
    this.body,
    this.image,
    this.readAt,
  });

  final String id;
  final String conversationId;
  final String clientMessageId;
  final bool sentByMe;
  final ChatMessageType type;

  /// The text, or an image's caption (null without one).
  final String? body;
  final ChatImage? image;
  final DateTime? readAt;
  final DateTime createdAt;

  ChatMessage readBy(DateTime at) => ChatMessage(
    id: id,
    conversationId: conversationId,
    clientMessageId: clientMessageId,
    sentByMe: sentByMe,
    type: type,
    createdAt: createdAt,
    body: body,
    image: image,
    readAt: readAt ?? at,
  );

  /// The server's order, `(createdAt, id)` (§3.2): never the device clock.
  static int compare(ChatMessage a, ChatMessage b) {
    final t = a.createdAt.compareTo(b.createdAt);
    return t != 0 ? t : a.id.compareTo(b.id);
  }
}

/// A push from the server (§6). Hints and new messages; a reconnect means "re-read what you show".
sealed class ChatEvent {
  const ChatEvent();
}

class ChatReconnected extends ChatEvent {
  const ChatReconnected();
}

class ChatMessageArrived extends ChatEvent {
  const ChatMessageArrived(this.message);

  final ChatMessage message;
}

class ChatRead extends ChatEvent {
  const ChatRead({
    required this.conversationId,
    required this.readerId,
    required this.upToMessageId,
    required this.readAt,
  });

  final String conversationId;
  final String readerId;
  final String upToMessageId;
  final DateTime readAt;
}

/// Blocked or unblocked: re-read the conversation.
class ChatConversationChanged extends ChatEvent {
  const ChatConversationChanged(this.conversationId);

  final String conversationId;
}

enum OutboxStatus { queued, sending, failed }

/// A message not stored by the server yet. [id] is the `clientMessageId` of every attempt, so a retry never
/// duplicates it.
class OutboxMessage {
  const OutboxMessage({
    required this.id,
    required this.conversationId,
    required this.createdAt,
    this.body,
    this.photoPath,
    this.status = OutboxStatus.queued,
    this.refusal,
  });

  /// Null when the stored entry can't be read.
  static OutboxMessage? fromJson(Object? json) {
    if (json case {
      'id': final String id,
      'conversationId': final String conversationId,
      'createdAt': final int createdAt,
    }) {
      return OutboxMessage(
        id: id,
        conversationId: conversationId,
        createdAt: DateTime.fromMillisecondsSinceEpoch(createdAt, isUtc: true),
        body: json['body'] as String?,
        photoPath: json['photoPath'] as String?,
        status: json['failed'] == true ? OutboxStatus.failed : OutboxStatus.queued,
        refusal: switch (json['refusal']) {
          {'code': final String code, 'message': final String? message} => ApiError(code: code, message: message),
          _ => null,
        },
      );
    }
    return null;
  }

  final String id;
  final String conversationId;
  final String? body;

  /// A local image file, uploaded when the message is sent.
  final String? photoPath;

  /// The device clock: only shown on the waiting bubble, and used to give up on an old message.
  final DateTime createdAt;
  final OutboxStatus status;

  /// Why the server refused a failed message for good; null when trying again may work.
  final ApiError? refusal;

  /// The refusal still stands. A block or a closed listing is over once the chat [canSend] again; a feed ban
  /// doesn't show in the conversation (chat.md §3.1).
  ApiError? standingRefusal({required bool canSend}) => canSend && refusal?.code != 'FEED_BANNED' ? null : refusal;

  OutboxMessage withStatus(OutboxStatus status, {DateTime? createdAt, ApiError? refusal}) => OutboxMessage(
    id: id,
    conversationId: conversationId,
    createdAt: createdAt ?? this.createdAt,
    body: body,
    photoPath: photoPath,
    status: status,
    refusal: refusal,
  );

  Map<String, Object?> toJson() => {
    'id': id,
    'conversationId': conversationId,
    'createdAt': createdAt.millisecondsSinceEpoch,
    'body': ?body,
    'photoPath': ?photoPath,
    if (status == OutboxStatus.failed) 'failed': true,
    if (refusal case final r?) 'refusal': {'code': r.code, 'message': r.message},
  };
}
