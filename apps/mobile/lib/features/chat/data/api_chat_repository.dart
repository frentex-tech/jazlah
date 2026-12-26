import 'package:jazla_api/jazla_api.dart' hide ChatMessageType;
import 'package:jazla_api/jazla_api.dart' as api show ChatMessageType;
import 'package:jazlah/core/media/media_upload.dart';
import 'package:jazlah/core/realtime/rt_socket.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/chat/data/chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';

/// CHT-API-1's routes (#155) and the `chat.*` pushes of the session's shared socket (none without one).
class ApiChatRepository implements ChatRepository {
  ApiChatRepository(this._client, RtSocket? socket)
    : _api = _client.getCustomerChatApi(),
      events = socket == null ? const Stream.empty() : socket.events.map(chatEventOf).where((e) => e != null).cast();

  final JazlaApi _client;
  final CustomerChatApi _api;

  /// By message: a retry doesn't upload its photo twice, and the same photo in another message is a new upload, since
  /// the API takes an upload for one message only.
  final Map<String, MediaUploader> _uploads = {};

  @override
  final Stream<ChatEvent> events;

  @override
  Future<Conversation> open(ChatContextType type, String contextId) async => _conversation(
    (await _api.customerOpenConversation(
      openConversationDto: OpenConversationDto(
        contextType: switch (type) {
          ChatContextType.listing => ConversationContextType.listing,
          ChatContextType.buyRequest => ConversationContextType.buyRequest,
        },
        contextId: contextId,
      ),
    )).data!,
  );

  @override
  Future<CatalogPage<Conversation>> conversations({String? requestId, String? cursor}) async {
    final page = (await _api.customerListConversations(
      cursor: cursor,
      contextType: requestId == null ? null : ConversationContextType.buyRequest,
      contextId: requestId,
    )).data!;
    return CatalogPage([...page.items.map(_conversation)], page.nextCursor);
  }

  @override
  Future<Conversation> conversation(String id) async =>
      _conversation((await _api.customerGetConversation(id: id)).data!);

  @override
  Future<int> unread() async => (await _api.customerGetChatUnread()).data!.messages.toInt();

  @override
  Future<CatalogPage<ChatMessage>> messages(String conversationId, {String? cursor}) async {
    final page = (await _api.customerListChatMessages(id: conversationId, cursor: cursor, limit: 30)).data!;
    return CatalogPage([...page.items.map(_message)], page.nextCursor);
  }

  @override
  Future<List<ChatMessage>> messagesAfter(String conversationId, String messageId, {required int limit}) async => [
    ...(await _api.customerListChatMessages(id: conversationId, after: messageId, limit: limit)).data!.items.map(
      _message,
    ),
  ];

  @override
  Future<ChatMessage> message(String conversationId, String messageId) async =>
      _message((await _api.customerGetChatMessage(id: conversationId, messageId: messageId)).data!);

  @override
  Future<ChatMessage> send(OutboxMessage message) async {
    final photo = message.photoPath;
    final mediaId = photo == null
        ? null
        : await _uploads
              .putIfAbsent(
                message.id,
                () => MediaUploader(_client, RequestCustomerUploadDtoPurposeEnum.chatPeriodImage),
              )
              .upload(photo);
    final sent = (await _api.customerSendChatMessage(
      id: message.conversationId,
      sendChatMessageDto: SendChatMessageDto(
        clientMessageId: message.id,
        type: photo == null ? api.ChatMessageType.text : api.ChatMessageType.image,
        body: message.body,
        mediaId: mediaId,
      ),
    )).data!;
    _uploads.remove(message.id);
    return _message(sent);
  }

  @override
  Future<Conversation> markRead(String conversationId, String upToMessageId) async => _conversation(
    (await _api.customerReadConversation(
      id: conversationId,
      readConversationDto: ReadConversationDto(upToMessageId: upToMessageId),
    )).data!,
  );

  @override
  Future<void> block(String userId) => _api.customerBlockUser(id: userId);

  @override
  Future<void> unblock(String userId) => _api.customerUnblockUser(id: userId);

  /// Safe to repeat: the API answers the report already open on the same target.
  @override
  Future<void> report({required String targetType, required String targetId, required String reason}) =>
      _client.getCustomerReportsApi().customerCreateReport(
        createFeedReportDto: CreateFeedReportDto(
          targetType: FeedReportTargetType.values.firstWhere((t) => t.value == targetType),
          targetId: targetId,
          reason: FeedReportReason.values.firstWhere((r) => r.value == reason),
        ),
      );
}

/// The push as the chat's event (chat.md §6); null for another module's, or a payload this version can't read.
ChatEvent? chatEventOf(RtEvent e) {
  try {
    return switch ((e.name, e.data)) {
      (null, _) => const ChatReconnected(),
      ('chat.message', {'message': final Map<dynamic, dynamic> m}) => ChatMessageArrived(
        _message(ChatMessageResponseDto.fromJson(m.cast())),
      ),
      (
        'chat.read',
        {
          'conversationId': final String conversationId,
          'readerId': final String readerId,
          'upToMessageId': final String upToMessageId,
          'readAt': final String readAt,
        },
      ) =>
        ChatRead(
          conversationId: conversationId,
          readerId: readerId,
          upToMessageId: upToMessageId,
          readAt: DateTime.parse(readAt),
        ),
      ('chat.conversation', {'conversationId': final String id}) => ChatConversationChanged(id),
      _ => null,
    };
  } on Object {
    return null;
  }
}

ChatMessageType _type(api.ChatMessageType t) =>
    t == api.ChatMessageType.image ? ChatMessageType.image : ChatMessageType.text;

ChatMessage _message(ChatMessageResponseDto m) => ChatMessage(
  id: m.id,
  conversationId: m.conversationId,
  clientMessageId: m.clientMessageId,
  sentByMe: m.sentByMe,
  type: _type(m.type),
  body: m.body,
  image: m.image == null ? null : ChatImage(url: m.image!.url),
  readAt: m.readAt,
  createdAt: m.createdAt,
);

Conversation _conversation(ConversationResponseDto c) => Conversation(
  id: c.id,
  context: _context(c.context),
  counterpartId: c.counterpart.userId,
  counterpartName: c.counterpart.name,
  lastMessage: switch (c.lastMessage) {
    null => null,
    final m => ChatLastMessage(id: m.id, type: _type(m.type), body: m.body, sentByMe: m.sentByMe, at: m.createdAt),
  },
  unreadCount: c.unreadCount.toInt(),
  counterpartReadUpTo: c.counterpartReadUpToMessageId,
  blockedByMe: c.blockedByMe,
  canSend: c.canSend,
  readOnly: c.canSend
      ? null
      : ChatReadOnly.values.firstWhere((r) => r.code == c.readOnlyReason?.value, orElse: () => ChatReadOnly.other),
  lastMessageAt: c.lastMessageAt,
);

ChatContext _context(ConversationContextResponseDto c) => ChatContext(
  type: c.type == ConversationContextType.buyRequest ? ChatContextType.buyRequest : ChatContextType.listing,
  id: c.id,
  title: c.title,
  typeName: c.typeName == null ? null : {'ar': c.typeName!.ar, 'en': c.typeName!.en},
  quantity: c.quantity?.toInt(),
  imageUrl: c.imageUrl,
  available: c.available,
  priceHalalas: c.priceHalalasPerUnit?.toInt(),
  unit: c.unit?.value,
  unitWeightKg: c.unitWeightKg?.toInt(),
);
