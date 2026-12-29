import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/realtime/rt_socket_provider.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/chat/data/api_chat_repository.dart';
import 'package:jazlah/features/chat/data/chat_repository.dart';
import 'package:jazlah/features/chat/data/mock_chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;

/// The API's chat on the session's shared socket: read it only while chat is on, since that opens the socket.
final chatRepositoryProvider = Provider<ChatRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return Env.useMocks ? MockChatRepository() : ApiChatRepository(ref.watch(apiProvider), ref.watch(rtSocketProvider));
});

/// "Now", for the times on screen and the age of an unsent message (a seam for tests).
final chatClockProvider = Provider<DateTime Function()>((ref) => DateTime.now);

/// Chat runs only for a signed-in customer while the flag is on.
final chatOnProvider = Provider<bool>(
  (ref) => ref.watch(featureOnProvider(Feature.chat)) && ref.watch(sessionProvider) == SessionStatus.signedIn,
);

/// The unread messages, live, for a badge; 0 while chat is off, loading or failed.
final chatUnreadProvider = Provider<int>((ref) => ref.watch(_unreadProvider).value ?? 0);

final _unreadProvider = AsyncNotifierProvider<_UnreadCount, int>(_UnreadCount.new, retry: (_, _) => null);

class _UnreadCount extends AsyncNotifier<int> {
  @override
  Future<int> build() async {
    if (!ref.watch(chatOnProvider)) return 0;
    final reconnect = ref.watch(_chatReconnectProvider)..setUnread(refresh);
    final repo = ref.watch(chatRepositoryProvider);
    final sub = repo.events.listen((e) {
      if (e is! ChatConversationChanged && e is! ChatReconnected) ref.invalidateSelf();
    });
    ref
      ..onDispose(() => reconnect.setUnread(null))
      ..onDispose(sub.cancel);
    return repo.unread();
  }

  Future<void> refresh() async {
    if (!ref.mounted || !ref.read(chatOnProvider)) return;
    try {
      final count = await ref.read(chatRepositoryProvider).unread();
      if (ref.mounted) state = AsyncData(count);
    } on Object {
      // Unread failure must not block open chat catch-up or outbox flush.
    }
  }
}

/// Coordinates chat.md §6 reconnect order:
/// 1) unread count and conversation lists,
/// 2) open chat catch-up,
/// 3) outbox flush.
final _chatReconnectProvider = Provider<_ChatReconnect>((ref) {
  final reconnect = _ChatReconnect();
  final sub = ref.watch(chatRepositoryProvider).events.listen((e) {
    if (e is ChatReconnected) unawaited(reconnect.onReconnect());
  });
  ref
    ..onDispose(sub.cancel)
    ..onDispose(reconnect.dispose);
  return reconnect;
});

class _ChatReconnect {
  final _lists = <Future<void> Function()>{};
  final _chats = <Future<void> Function()>{};
  Future<void> Function()? _refreshUnread;
  Future<void> Function()? _flushOutbox;
  Completer<void>? _pending;
  bool _again = false;
  bool _disposed = false;

  void setUnread(Future<void> Function()? fn) => _refreshUnread = fn;
  void addList(Future<void> Function() fn) => _lists.add(fn);
  void removeList(Future<void> Function() fn) => _lists.remove(fn);
  void addChat(Future<void> Function() fn) => _chats.add(fn);
  void removeChat(Future<void> Function() fn) => _chats.remove(fn);
  void setOutbox(Future<void> Function()? fn) => _flushOutbox = fn;

  /// Waits for any in-flight reconnect catch-up (steps 1 and 2) to finish.
  Future<void> waitIfCatchingUp() => _pending?.future ?? Future.value();

  Future<void> onReconnect() async {
    if (_pending != null) {
      _again = true;
      return;
    }
    final done = _pending = Completer<void>();
    try {
      do {
        _again = false;
        // 1. Unread count and conversation list(s).
        final step1 = <Future<void>>[
          if (_refreshUnread case final unread?) unread().catchError((Object _) {}),
          for (final fn in [..._lists]) fn().catchError((Object _) {}),
        ];
        if (step1.isNotEmpty) await Future.wait(step1);
        if (_disposed) return;

        // 2. Open conversation catch-up.
        final step2 = <Future<void>>[
          for (final fn in [..._chats]) fn().catchError((Object _) {}),
        ];
        if (step2.isNotEmpty) await Future.wait(step2);
        if (_disposed) return;
      } while (_again);
    } finally {
      _pending = null;
      if (!done.isCompleted) done.complete();
    }
    // 3. Flush outbox.
    if (!_disposed) unawaited(_flushOutbox?.call());
  }

  void dispose() {
    _disposed = true;
    if (_pending case final p? when !p.isCompleted) p.complete();
  }
}

// ---- the outbox --------------------------------------------------------------------------------------------------

/// The messages the server hasn't stored yet, oldest first, kept on the device until they are.
///
/// They go out one by one. Without a connection a message waits and is sent on reconnect; after [ChatOutbox.giveUpAfter] it is
/// marked failed instead, so an old question isn't sent long after the customer forgot it. Any refusal marks it
/// failed at once; the customer retries it from the chat, unless another try can't work: then the chat says why.
final NotifierProvider<ChatOutbox, List<OutboxMessage>> chatOutboxProvider =
    NotifierProvider<ChatOutbox, List<OutboxMessage>>(ChatOutbox.new);

class ChatOutbox extends Notifier<List<OutboxMessage>> {
  static const storageKey = 'chat.outbox';
  static const giveUpAfter = Duration(hours: 1);

  /// How often a waiting message is tried again when no reconnect says so.
  static const retryEvery = Duration(seconds: 15);

  /// The refusals another try can't change (chat.md §5.7).
  static const _final = {'FEED_BANNED', 'USER_BLOCKED', 'CONVERSATION_READ_ONLY'};

  Timer? _retry;
  bool _running = false;
  bool _limited = false;

  @override
  List<OutboxMessage> build() {
    // Another account never sends this one's messages.
    ref.listen(accountDataClearedProvider, (_, _) => _set(const []));
    final on = ref.watch(chatOnProvider);
    final reconnect = ref.watch(_chatReconnectProvider)..setOutbox(flush);
    final sub = ref.watch(chatRepositoryProvider).events.listen((e) {
      // The server stored it but its answer was lost.
      if (e case ChatMessageArrived(:final message) when message.sentByMe) _remove(message.clientMessageId);
    });
    ref
      ..onDispose(() => reconnect.setOutbox(null))
      ..onDispose(sub.cancel)
      ..onDispose(() {
        _retry?.cancel();
        _limited = false;
      });
    final stored = _load();
    if (on && stored.isNotEmpty) scheduleMicrotask(() => unawaited(flush()));
    return stored;
  }

  List<OutboxMessage> _load() {
    final raw = ref.read(prefsProvider).getString(storageKey);
    if (raw == null) return const [];
    try {
      return [for (final j in jsonDecode(raw) as List) ?OutboxMessage.fromJson(j)];
    } on Object {
      return const [];
    }
  }

  void _set(List<OutboxMessage> next) {
    state = next;
    final prefs = ref.read(prefsProvider);
    unawaited(
      next.isEmpty
          ? prefs.remove(storageKey)
          : prefs.setString(storageKey, jsonEncode([for (final m in next) m.toJson()])),
    );
  }

  bool _has(String id) => state.any((m) => m.id == id);

  void _remove(String id) {
    if (_has(id)) _set([...state.where((m) => m.id != id)]);
  }

  void _mark(String id, OutboxStatus status, {ApiError? refusal}) {
    if (_has(id)) _set([for (final m in state) m.id == id ? m.withStatus(status, refusal: refusal) : m]);
  }

  void add(String conversationId, {String? body, String? photoPath}) {
    final now = ref.read(chatClockProvider)().toUtc();
    _set([
      ...state,
      OutboxMessage(
        id: newIdempotencyKey(),
        conversationId: conversationId,
        body: body,
        photoPath: photoPath,
        createdAt: now,
      ),
    ]);
    unawaited(flush());
  }

  /// The customer's «أعد المحاولة»: back in the queue with a fresh age, under the same id. False, and the message is
  /// dropped, when its photo is no longer on the device.
  bool retry(String id) {
    if (state.any((m) => m.id == id && _photoGone(m))) {
      _remove(id);
      return false;
    }
    final now = ref.read(chatClockProvider)().toUtc();
    _set([for (final m in state) m.id == id ? m.withStatus(OutboxStatus.queued, createdAt: now) : m]);
    unawaited(flush());
    return true;
  }

  /// A picked photo lives in the system's temporary folder, which may be emptied before a late retry.
  static bool _photoGone(OutboxMessage m) => m.photoPath != null && !File(m.photoPath!).existsSync();

  /// The customer gives up on a message that wasn't sent.
  void discard(String id) => _remove(id);

  /// Sends what waits, in order.
  // shortcut: one queue for every chat, so a photo that keeps timing out holds up the others for up to [giveUpAfter];
  // skip only its own conversation if customers run into it.
  Future<void> flush() async {
    if (_running || _limited) return;
    _running = true;
    _retry?.cancel();
    try {
      while (ref.mounted && ref.read(chatOnProvider) && !_limited) {
        await ref.read(_chatReconnectProvider).waitIfCatchingUp();
        if (!ref.mounted || !ref.read(chatOnProvider) || _limited) return;
        final next = state.where((m) => m.status != OutboxStatus.failed).firstOrNull;
        if (next == null) return;
        if (!await _send(next)) return;
      }
    } finally {
      _running = false;
    }
  }

  /// False when the queue has to wait.
  Future<bool> _send(OutboxMessage m) async {
    if (_photoGone(m)) {
      _mark(m.id, OutboxStatus.failed);
      return true;
    }
    // The app was closed or the queue held up meanwhile.
    if (ref.read(chatClockProvider)().toUtc().difference(m.createdAt) >= giveUpAfter) {
      _mark(m.id, OutboxStatus.failed);
      return true;
    }
    _mark(m.id, OutboxStatus.sending);
    final account = ref.read(accountDataClearedProvider);
    try {
      final sent = await ref.read(chatRepositoryProvider).send(m);
      if (!ref.mounted) return false;
      // The open chat shows the stored message before the waiting one goes, so the bubble never blinks.
      _openChat(m.conversationId)?.merge([sent]);
      _remove(m.id);
      return true;
    } on Object catch (e) {
      if (!ref.mounted) return false;
      if (account != ref.read(accountDataClearedProvider)) return true;
      final error = ApiError.from(e);
      if (error.code == 'RATE_LIMITED' || error.code == ApiError.network) {
        final old = ref.read(chatClockProvider)().toUtc().difference(m.createdAt) >= giveUpAfter;
        _mark(m.id, old ? OutboxStatus.failed : OutboxStatus.queued);
        if (old) return true;
        _limited = error.code == 'RATE_LIMITED';
        _retry = Timer(error.retryAfter ?? retryEvery, () {
          _limited = false;
          unawaited(flush());
        });
        return false;
      }
      _mark(m.id, OutboxStatus.failed, refusal: _final.contains(error.code) ? error : null);
      // Blocked, closed or gone since the chat was read: show its real state.
      if (_openChat(m.conversationId) case final chat?) unawaited(chat.refreshConversation());
      return true;
    }
  }

  /// The chat's controller while its screen is open.
  // The replacement the deprecation names, `provider.exist`, is not in riverpod 3.5.
  // ignore: deprecated_member_use
  ChatController? _openChat(String id) => ref.exists(chatProvider(id)) ? ref.read(chatProvider(id).notifier) : null;
}

// ---- the conversations -------------------------------------------------------------------------------------------

/// Goes up after each block or unblock, so what hides or marks a blocked user (the feed) is read again.
final chatBlocksChangedProvider = NotifierProvider<ChatBlocksChanged, int>(ChatBlocksChanged.new);

class ChatBlocksChanged extends Notifier<int> {
  @override
  int build() => 0;

  void fire() => state++;
}

/// All my conversations, or with a buy request's id the ones about it.
final AsyncNotifierProviderFamily<ConversationPages, PagedList<Conversation>, String?> conversationsProvider =
    AsyncNotifierProvider.autoDispose.family<ConversationPages, PagedList<Conversation>, String?>(
      ConversationPages.new,
      retry: (_, _) => null,
    );

/// The list, kept live: a change re-reads its own row, a reconnect re-reads the first page. The rows already loaded
/// stay, so the scroll position holds.
class ConversationPages extends PagedNotifier<Conversation> {
  ConversationPages(this.requestId);

  final String? requestId;

  @override
  Future<PagedList<Conversation>> build() {
    final reconnect = ref.watch(_chatReconnectProvider);
    Future<void> onReconnect() => _refresh(() async => (await fetch(null)).items);
    reconnect.addList(onReconnect);
    final sub = ref.watch(chatRepositoryProvider).events.listen((e) {
      switch (e) {
        case ChatReconnected():
          break;
        case ChatMessageArrived(:final message):
          _row(message.conversationId);
        case ChatRead(:final conversationId) || ChatConversationChanged(:final conversationId):
          _row(conversationId);
      }
    });
    ref
      ..onDispose(() => reconnect.removeList(onReconnect))
      ..onDispose(sub.cancel);
    return super.build();
  }

  void _row(String id) => unawaited(_refresh(() async => [await ref.read(chatRepositoryProvider).conversation(id)]));

  Future<void> _last = Future.value();

  Future<void> _refresh(Future<List<Conversation>> Function() read) => _last = _last.then((_) => _apply(read));

  Future<void> _apply(Future<List<Conversation>> Function() read) async {
    try {
      await future; // the first page: an event during its load is applied after it
      final fresh = [...(await read()).where(_mine)];
      final current = ref.mounted ? state.value : null;
      if (current == null) return;
      final ids = {for (final c in fresh) c.id};
      final items = [...fresh, ...current.items.where((c) => !ids.contains(c.id))]
        ..sort((a, b) => b.lastMessageAt.compareTo(a.lastMessageAt));
      state = AsyncData(PagedList(items, current.nextCursor, moreError: current.moreError));
    } on Object {
      // The rows stay as they are; the next event or a pull re-reads them.
    }
  }

  /// As the server lists them.
  bool _mine(Conversation c) => requestId == null
      ? c.lastMessage != null
      : c.context.type == ChatContextType.buyRequest && c.context.id == requestId;

  @override
  Future<CatalogPage<Conversation>> fetch(String? cursor) =>
      ref.read(chatRepositoryProvider).conversations(requestId: requestId, cursor: cursor);

  @override
  String idOf(Conversation item) => item.id;
}

// ---- one chat ----------------------------------------------------------------------------------------------------

class ChatState {
  const ChatState({
    required this.conversation,
    required this.messages,
    required this.nextCursor,
    this.loadingMore = false,
    this.moreError,
  });

  final Conversation conversation;

  /// Newest first, in the server's order.
  final List<ChatMessage> messages;
  final String? nextCursor;
  final bool loadingMore;
  final Object? moreError;

  ChatState _with({Conversation? conversation, List<ChatMessage>? messages}) => ChatState(
    conversation: conversation ?? this.conversation,
    messages: messages ?? this.messages,
    nextCursor: nextCursor,
    loadingMore: loadingMore,
    moreError: moreError,
  );
}

final AsyncNotifierProviderFamily<ChatController, ChatState, String> chatProvider = AsyncNotifierProvider.autoDispose
    .family<ChatController, ChatState, String>(ChatController.new, retry: (_, _) => null);

class ChatController extends AsyncNotifier<ChatState> {
  ChatController(this.id);

  final String id;

  /// The newest message with nothing missing before it. The newest one on screen won't do: a message I send while
  /// disconnected would hide the ones that arrived before it.
  ChatMessage? _anchor;

  /// A reconnect whose gap isn't read yet: a push doesn't move [_anchor] until it is.
  bool _gap = false;
  bool _resyncing = false;
  Timer? _retry;

  /// The newest message already reported as read.
  String? _seen;

  /// Monotonic counter so an older conversation read never overwrites a newer one.
  int _conversationSeq = 0;

  ChatRepository get _repo => ref.read(chatRepositoryProvider);

  @override
  Future<ChatState> build() async {
    _seen = null;
    _gap = false;
    _conversationSeq = 0;
    final repo = ref.watch(chatRepositoryProvider);
    final reconnect = ref.watch(_chatReconnectProvider);
    Future<void> onReconnect() {
      _gap = true;
      return _onLoadedAsync(_resync);
    }
    reconnect.addChat(onReconnect);
    final sub = repo.events.listen(_onEvent);
    ref
      ..onDispose(() => reconnect.removeChat(onReconnect))
      ..onDispose(sub.cancel)
      ..onDispose(() => _retry?.cancel());
    final conversation = repo.conversation(id);
    final messages = repo.messages(id);
    await Future.wait([conversation, messages]);
    final page = await messages;
    final sorted = _sorted(page.items, await conversation);
    _anchor = sorted.firstOrNull;
    return ChatState(conversation: await conversation, messages: sorted, nextCursor: page.nextCursor);
  }

  /// One per id, newest first, with the other user's reads applied (§3.1). The later copy wins, but a read message
  /// stays read: a send's answer can come after the `chat.read` of that same message.
  static List<ChatMessage> _sorted(Iterable<ChatMessage> messages, Conversation c) {
    final byId = <String, ChatMessage>{};
    for (final m in messages) {
      final read = byId[m.id]?.readAt;
      byId[m.id] = read == null ? m : m.readBy(read);
    }
    final list = byId.values.toList()..sort((a, b) => ChatMessage.compare(b, a));
    final read = list.indexWhere((m) => m.id == c.counterpartReadUpTo);
    if (read < 0) return list;
    final at = list[read].readAt ?? list[read].createdAt;
    return [for (final (i, m) in list.indexed) i >= read && m.sentByMe ? m.readBy(at) : m];
  }

  /// After the first read, so an event during it isn't lost.
  Future<void> _onLoaded(void Function() apply) async {
    try {
      await future;
    } on Object {
      return; // the error state; a retry reads everything again
    }
    if (ref.mounted && state.hasValue) apply();
  }

  void _onEvent(ChatEvent e) {
    switch (e) {
      case ChatReconnected():
        break;
      case ChatMessageArrived(:final message) when message.conversationId == id:
        unawaited(
          _onLoaded(() {
            merge([message]);
            if (!_gap && !_resyncing) _moveAnchor(message);
          }),
        );
      case ChatRead(:final conversationId, :final readerId, :final upToMessageId, :final readAt)
          when conversationId == id:
        unawaited(
          _onLoaded(() {
            final s = state.requireValue;
            final byThem = readerId == s.conversation.counterpartId;
            final from = s.messages.indexWhere((m) => m.id == upToMessageId);
            if (from < 0) return;
            state = AsyncData(
              s._with(
                messages: [
                  for (final (i, m) in s.messages.indexed) i >= from && m.sentByMe == byThem ? m.readBy(readAt) : m,
                ],
              ),
            );
          }),
        );
      case ChatConversationChanged(:final conversationId) when conversationId == id:
        unawaited(refreshConversation());
      case _:
        break;
    }
  }

  void _moveAnchor(ChatMessage m) {
    if (_anchor == null || ChatMessage.compare(m, _anchor!) > 0) _anchor = m;
  }

  /// Adds messages the server stored; one already shown is replaced, never repeated.
  void merge(List<ChatMessage> messages) {
    final s = state.value;
    if (s == null || messages.isEmpty) return;
    state = AsyncData(s._with(messages: _sorted([...s.messages, ...messages], s.conversation)));
  }

  Future<void> _readConversation() async {
    final seq = ++_conversationSeq;
    final c = await _repo.conversation(id);
    if (!ref.mounted || seq != _conversationSeq) return;
    final s = state.value;
    if (s != null) state = AsyncData(s._with(conversation: c, messages: _sorted(s.messages, c)));
  }

  /// The block and read-only state, the card and the other user's reads.
  Future<void> refreshConversation() => _onLoadedAsync(_readConversation);

  Future<void> _onLoadedAsync(Future<void> Function() f) async {
    try {
      await future;
      if (ref.mounted) await f();
    } on Object {
      // What is on screen stays; the next event or reconnect reads again.
    }
  }

  /// §6 after a reconnect: everything after [_anchor], page by page, then the conversation. A failure tries again.
  Future<void> _resync() async {
    if (_resyncing) return; // the running one sees the new gap when it ends
    _resyncing = true;
    _retry?.cancel();
    try {
      while (_gap && ref.mounted) {
        _gap = false;
        await _readGap();
        await _readConversation();
      }
    } on Object {
      if (!ref.mounted) return;
      _gap = true;
      _retry = Timer(ChatOutbox.retryEvery, () => unawaited(_resync()));
    } finally {
      _resyncing = false;
    }
  }

  Future<void> _readGap() async {
    const limit = 50;
    // Pushes that arrive meanwhile are newer than the gap: they show at once, and the pages below cover them too.
    final anchor = _anchor;
    if (anchor == null) {
      final page = await _repo.messages(id);
      final s = ref.mounted ? state.value : null;
      if (s == null) return;
      state = AsyncData(
        ChatState(
          conversation: s.conversation,
          messages: _sorted([...page.items, ...s.messages], s.conversation),
          nextCursor: page.nextCursor,
        ),
      );
      page.items.forEach(_moveAnchor);
      return;
    }
    var after = anchor.id;
    while (true) {
      final page = await _repo.messagesAfter(id, after, limit: limit);
      if (!ref.mounted) return;
      merge(page);
      page.forEach(_moveAnchor);
      if (page.length < limit || page.last.id == after) return;
      after = page.last.id;
    }
  }

  Future<void> loadMore({bool retry = false}) async {
    final s = state.value;
    if (s == null || s.nextCursor == null || s.loadingMore || (s.moreError != null && !retry)) return;
    ChatState paged(ChatState s, {String? cursor, bool loading = false, Object? error, List<ChatMessage>? messages}) =>
        ChatState(
          conversation: s.conversation,
          messages: messages ?? s.messages,
          nextCursor: cursor,
          loadingMore: loading,
          moreError: error,
        );
    state = AsyncData(paged(s, cursor: s.nextCursor, loading: true));
    try {
      final page = await _repo.messages(id, cursor: s.nextCursor);
      final now = ref.mounted ? state.value : null;
      if (now == null) return;
      state = AsyncData(
        paged(now, cursor: page.nextCursor, messages: _sorted([...page.items, ...now.messages], now.conversation)),
      );
    } on Object catch (e) {
      final now = ref.mounted ? state.value : null;
      if (now != null) state = AsyncData(paged(now, cursor: s.nextCursor, error: e));
    }
  }

  /// The customer is looking at the newest messages: tells the server, once per message.
  Future<void> markSeen() async {
    final newest = state.value?.messages.where((m) => !m.sentByMe).firstOrNull;
    if (newest == null || newest.readAt != null || newest.id == _seen) return;
    _seen = newest.id;
    try {
      await _repo.markRead(id, newest.id);
    } on Object {
      if (_seen == newest.id) _seen = null; // the next look tries again
    }
  }

  /// A fresh link for an image whose link expired. Throws when it can't be had.
  Future<void> refreshImage(String messageId) async {
    final m = await _repo.message(id, messageId);
    if (ref.mounted) merge([m]);
  }

  Future<void> setBlocked({required bool blocked}) async {
    final user = state.requireValue.conversation.counterpartId;
    final changed = ref.read(chatBlocksChangedProvider.notifier); // the chat may close meanwhile
    await (blocked ? _repo.block(user) : _repo.unblock(user));
    changed.fire();
    if (ref.mounted) await refreshConversation();
  }
}

/// Keeps the outbox running while the app is open, so a message left unsent goes out without opening its chat.
final chatSyncProvider = Provider<void>((ref) {
  if (ref.watch(chatOnProvider)) ref.listen(chatOutboxProvider, (_, _) {});
});
