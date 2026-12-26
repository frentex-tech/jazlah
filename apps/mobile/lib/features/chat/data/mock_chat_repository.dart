import 'dart:async';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/chat/data/chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';

/// The chat in memory (USE_MOCKS and tests), with the contract's rules: one stored message per client id, blocks and
/// unavailable contexts are read-only, an opened conversation shows in the list from its first message.
class MockChatRepository implements ChatRepository {
  MockChatRepository({DateTime Function()? now, this.delay = const Duration(milliseconds: 400), this.pageSize = 20})
    : _now = now ?? DateTime.now {
    _seed();
  }

  final DateTime Function() _now;
  final Duration delay;
  final int pageSize;

  /// Set to make every call fail with it (tests).
  ApiError? failWith;

  /// The reports sent, newest last.
  final reports = <({String targetType, String targetId, String reason})>[];

  final _events = StreamController<ChatEvent>.broadcast(sync: true);
  final _chats = <String, _Chat>{};
  final _blocked = <String>{};
  var _next = 1;

  @override
  Stream<ChatEvent> get events => _events.stream;

  void emit(ChatEvent e) => _events.add(e);

  void _seed() {
    final now = _now().toUtc();
    _Chat add(
      String id,
      String name,
      String title,
      String image, {
      required int price,
      String unit = 'bale',
      int? weight,
    }) => _chats[id] = _Chat(
      id: id,
      name: name,
      createdAt: now.subtract(const Duration(days: 8)),
      context: ChatContext(
        type: ChatContextType.listing,
        id: 'l-$id',
        title: title,
        available: true,
        imageUrl: image,
        priceHalalas: price,
        unit: unit,
        unitWeightKg: weight,
      ),
    );
    final a = add(
      'c1',
      'مؤسسة وادي الخير للأعلاف',
      'برسيم حجازي درجة أولى',
      'assets/images/mock/feed.webp',
      price: 3800,
      weight: 20,
    );
    _put(a, 'السلام عليكم، هل البرسيم الحجازي ما زال متوفرًا؟', now.subtract(const Duration(minutes: 14)), mine: true);
    _put(a, 'وعليكم السلام، نعم متوفر 120 حزمة.', now.subtract(const Duration(minutes: 12)));
    _put(a, 'هل التوصيل متاح إلى الرياض غدًا؟', now.subtract(const Duration(minutes: 3)));
    final b = add('c2', 'سلطان القحطاني', 'شعير مطحون للإبل', '', price: 5200, unit: 'bag', weight: 50);
    _put(b, 'تمام، أرسل لك الصور الآن', now.subtract(const Duration(days: 1)), read: true);
    final c = add('c3', 'مزارع النخيل للأعلاف', 'علف أغنام مركّز', '', price: 13500, unit: 'bag');
    _put(c, 'السعر 135.00 ر.س للكيس', now.subtract(const Duration(days: 3)), read: true);
    final d = add('c4', 'عبدالله الشمري', 'تبن قمح مكبوس', '', price: 1500);
    _put(d, 'شكرًا، سأتواصل معك الأسبوع القادم', now.subtract(const Duration(days: 4)), read: true);
  }

  ChatMessage _put(
    _Chat chat,
    String? body,
    DateTime at, {
    bool mine = false,
    bool read = false,
    String? clientId,
    String? photo,
  }) {
    final id = 'm${(_next++).toString().padLeft(5, '0')}';
    final m = ChatMessage(
      id: id,
      conversationId: chat.id,
      clientMessageId: clientId ?? 'k-$id',
      sentByMe: mine,
      type: photo == null ? ChatMessageType.text : ChatMessageType.image,
      body: body,
      image: photo == null ? null : ChatImage(url: photo),
      readAt: read ? at : null,
      createdAt: at,
    );
    chat.messages.add(m);
    return m;
  }

  /// A message from the other user; [notify] false is one that arrived while disconnected.
  ChatMessage receive(String conversationId, String? body, {bool notify = true, String? photo}) {
    final m = _put(_chats[conversationId]!, body, _now().toUtc(), photo: photo);
    if (notify) emit(ChatMessageArrived(m));
    return m;
  }

  /// The other user reads everything I sent; [notify] false is while disconnected.
  void counterpartReads(String conversationId, {bool notify = true}) {
    final chat = _chats[conversationId]!;
    final at = _now().toUtc();
    final last = chat.messages.lastWhere((m) => m.sentByMe);
    chat.messages.setAll(0, [for (final m in chat.messages) m.sentByMe ? m.readBy(at) : m]);
    if (notify) {
      emit(ChatRead(conversationId: chat.id, readerId: 'u-${chat.id}', upToMessageId: last.id, readAt: at));
    }
  }

  /// Makes the conversation read-only for a reason that isn't my block; null lifts it.
  void setReadOnly(String conversationId, ChatReadOnly? reason) {
    _chats[conversationId]!.readOnly = reason;
    emit(ChatConversationChanged(conversationId));
  }

  Future<void> _call() async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    if (failWith case final e?) throw e;
  }

  _Chat _chat(String id) => _chats[id] ?? (throw const ApiError(code: 'NOT_FOUND'));

  Conversation _view(_Chat c) {
    final readOnly = _blocked.contains('u-${c.id}') ? ChatReadOnly.blockedByMe : c.readOnly;
    final last = c.messages.lastOrNull;
    final available = c.readOnly != ChatReadOnly.contextUnavailable && c.context.available;
    return Conversation(
      id: c.id,
      context: ChatContext(
        type: c.context.type,
        id: c.context.id,
        available: available,
        title: c.context.title,
        typeName: c.context.typeName,
        quantity: c.context.quantity,
        imageUrl: c.context.imageUrl,
        priceHalalas: c.context.priceHalalas,
        unit: c.context.unit,
        unitWeightKg: c.context.unitWeightKg,
      ),
      counterpartId: 'u-${c.id}',
      counterpartName: c.name,
      lastMessage: last == null
          ? null
          : ChatLastMessage(
              id: last.id,
              type: last.type,
              body: last.body,
              sentByMe: last.sentByMe,
              at: last.createdAt,
            ),
      unreadCount: c.messages.where((m) => !m.sentByMe && m.readAt == null).length,
      counterpartReadUpTo: c.messages.where((m) => m.sentByMe && m.readAt != null).lastOrNull?.id,
      blockedByMe: _blocked.contains('u-${c.id}'),
      canSend: readOnly == null,
      readOnly: readOnly,
      lastMessageAt: last?.createdAt ?? c.createdAt,
    );
  }

  @override
  Future<Conversation> open(ChatContextType type, String contextId) async {
    await _call();
    final found = _chats.values.where((c) => c.context.type == type && c.context.id == contextId).firstOrNull;
    if (found != null) return _view(found);
    final id = 'c${_chats.length + 1}';
    final request = type == ChatContextType.buyRequest;
    return _view(
      _chats[id] = _Chat(
        id: id,
        name: 'محمد العتيبي',
        createdAt: _now().toUtc(),
        context: ChatContext(
          type: type,
          id: contextId,
          title: request ? null : 'برسيم حجازي درجة أولى',
          typeName: const {'ar': 'برسيم', 'en': 'Alfalfa'},
          quantity: request ? 5 : 40,
          available: true,
          priceHalalas: request ? null : 3500,
          unit: request ? 'ton' : 'bale',
          unitWeightKg: request ? null : 20,
        ),
      ),
    );
  }

  @override
  Future<CatalogPage<Conversation>> conversations({String? requestId, String? cursor}) async {
    await _call();
    bool shown(_Chat c) => requestId == null
        ? c.messages.isNotEmpty
        : c.context.type == ChatContextType.buyRequest && c.context.id == requestId;
    final all = [for (final c in _chats.values.where(shown)) _view(c)]
      ..sort((a, b) => b.lastMessageAt.compareTo(a.lastMessageAt));
    return _page(all, cursor);
  }

  CatalogPage<T> _page<T>(List<T> all, String? cursor) {
    final from = int.parse(cursor ?? '0');
    final to = from + pageSize;
    return CatalogPage(all.skip(from).take(pageSize).toList(), to < all.length ? '$to' : null);
  }

  @override
  Future<Conversation> conversation(String id) async {
    await _call();
    return _view(_chat(id));
  }

  @override
  Future<int> unread() async {
    await _call();
    return _chats.values.fold<int>(0, (n, c) => n + _view(c).unreadCount);
  }

  @override
  Future<CatalogPage<ChatMessage>> messages(String conversationId, {String? cursor}) async {
    await _call();
    return _page(_chat(conversationId).messages.reversed.toList(), cursor);
  }

  @override
  Future<List<ChatMessage>> messagesAfter(String conversationId, String messageId, {required int limit}) async {
    await _call();
    final all = _chat(conversationId).messages;
    final i = all.indexWhere((m) => m.id == messageId);
    if (i < 0) throw const ApiError(code: 'VALIDATION_FAILED');
    return all.skip(i + 1).take(limit).toList();
  }

  @override
  Future<ChatMessage> message(String conversationId, String messageId) async {
    await _call();
    return _chat(conversationId).messages.firstWhere(
      (m) => m.id == messageId,
      orElse: () => throw const ApiError(code: 'NOT_FOUND'),
    );
  }

  @override
  Future<ChatMessage> send(OutboxMessage message) async {
    await _call();
    final chat = _chat(message.conversationId);
    // §5.7: the stored message first, then the rules.
    final stored = chat.messages.where((m) => m.sentByMe && m.clientMessageId == message.id).firstOrNull;
    if (stored != null) return stored;
    switch (_view(chat).readOnly) {
      case ChatReadOnly.banned:
        throw const ApiError(code: 'FEED_BANNED', message: 'تم إيقافك من سوق الأعلاف');
      case ChatReadOnly.blockedByMe || ChatReadOnly.blockedMe:
        throw const ApiError(code: 'USER_BLOCKED', message: 'لا يمكنك مراسلة هذا المستخدم');
      case null:
        break;
      case _:
        throw const ApiError(code: 'CONVERSATION_READ_ONLY', message: 'هذه المحادثة للقراءة فقط');
    }
    final body = message.body?.trim() ?? '';
    if (body.length > maxChatBody || (body.isEmpty && message.photoPath == null)) {
      throw const ApiError(code: 'VALIDATION_FAILED');
    }
    final sent = _put(
      chat,
      body.isEmpty ? null : body,
      _now().toUtc(),
      mine: true,
      clientId: message.id,
      photo: message.photoPath,
    );
    emit(ChatMessageArrived(sent));
    return sent;
  }

  @override
  Future<Conversation> markRead(String conversationId, String upToMessageId) async {
    await _call();
    final chat = _chat(conversationId);
    final i = chat.messages.indexWhere((m) => m.id == upToMessageId);
    if (i < 0) throw const ApiError(code: 'VALIDATION_FAILED');
    final at = _now().toUtc();
    var changed = false;
    for (var k = 0; k <= i; k++) {
      final m = chat.messages[k];
      if (m.sentByMe || m.readAt != null) continue;
      chat.messages[k] = m.readBy(at);
      changed = true;
    }
    if (changed) {
      emit(ChatRead(conversationId: chat.id, readerId: 'me', upToMessageId: upToMessageId, readAt: at));
    }
    return _view(chat);
  }

  @override
  Future<void> block(String userId) async {
    await _call();
    _blocked.add(userId);
    emit(ChatConversationChanged(userId.substring(2)));
  }

  @override
  Future<void> unblock(String userId) async {
    await _call();
    _blocked.remove(userId);
    emit(ChatConversationChanged(userId.substring(2)));
  }

  @override
  Future<void> report({required String targetType, required String targetId, required String reason}) async {
    await _call();
    reports.add((targetType: targetType, targetId: targetId, reason: reason));
  }
}

class _Chat {
  _Chat({required this.id, required this.name, required this.context, required this.createdAt});

  final String id;
  final String name;
  final ChatContext context;
  final DateTime createdAt;
  final messages = <ChatMessage>[];
  ChatReadOnly? readOnly;
}
