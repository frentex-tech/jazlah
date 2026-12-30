import 'dart:async';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/chat/data/mock_chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// The outbox, the open chat, the list and the badge, against docs/contracts/v11-part4/chat.md (§3, §5.5-5.8, §6).
///
/// The seed: c1 has m00001 (mine, unread), m00002 and m00003 (theirs, unread); c2, c3 and c4 one read message each.

const _network = ApiError(code: ApiError.network);
const _blocked = ApiError(code: 'USER_BLOCKED');

/// The server, with a socket that can drop ([connected]) and calls that can be held, refused or lose their answer.
class _Server extends MockChatRepository {
  _Server({required super.now, required super.pageSize}) : super(delay: Duration.zero);

  bool connected = true;

  /// Every call, as `name:argument`.
  final calls = <String>[];
  final _before = <String, List<Future<void>>>{};
  final _after = <String, List<Future<void>>>{};

  Iterable<String> callsOf(String name) =>
      calls.where((c) => c.startsWith('$name:')).map((c) => c.substring(name.length + 1));

  /// The next call [name] waits for the completer before the server sees it.
  Completer<void> hold(String name) => _queue(_before, name);

  /// The next call [name] is done by the server at once; its answer waits for the completer.
  Completer<void> holdAnswer(String name) => _queue(_after, name);

  void fail(String name, ApiError error) => hold(name).completeError(error);

  void loseAnswer(String name) => holdAnswer(name).completeError(_network);

  Completer<void> _queue(Map<String, List<Future<void>>> map, String name) {
    final c = Completer<void>();
    // A failure set up before the call is awaited isn't an unhandled error.
    map.putIfAbsent(name, () => []).add(c.future..ignore());
    return c;
  }

  Future<T> _call<T>(String name, String arg, Future<T> Function() call) async {
    calls.add('$name:$arg');
    final before = _before[name];
    final after = _after[name];
    if (before != null && before.isNotEmpty) await before.removeAt(0);
    final held = after != null && after.isNotEmpty ? after.removeAt(0) : null;
    final answer = await call();
    if (held != null) await held;
    return answer;
  }

  /// Events missed while disconnected are not replayed (§6).
  @override
  void emit(ChatEvent e) {
    if (connected) super.emit(e);
  }

  void reconnect() {
    connected = true;
    emit(const ChatReconnected());
  }

  /// What c1 holds on the server since the seed, oldest first; not a counted call.
  Future<List<ChatMessage>> storedInC1() => super.messagesAfter('c1', 'm00003', limit: 1000);

  @override
  Future<ChatMessage> send(OutboxMessage message) => _call('send', message.id, () => super.send(message));

  @override
  Future<Conversation> conversation(String id) => _call('conversation', id, () => super.conversation(id));

  @override
  Future<CatalogPage<ChatMessage>> messages(String conversationId, {String? cursor}) =>
      _call('messages', conversationId, () => super.messages(conversationId, cursor: cursor));

  @override
  Future<List<ChatMessage>> messagesAfter(String conversationId, String messageId, {int limit = 50}) =>
      _call('after', messageId, () => super.messagesAfter(conversationId, messageId, limit: limit));

  @override
  Future<Conversation> markRead(String conversationId, String upToMessageId) =>
      _call('read', upToMessageId, () => super.markRead(conversationId, upToMessageId));

  @override
  Future<int> unread() => _call('unread', '', () => super.unread());

  @override
  Future<CatalogPage<Conversation>> conversations({String? requestId, String? cursor}) =>
      _call('conversations', requestId ?? '', () => super.conversations(requestId: requestId, cursor: cursor));
}

class _On extends Notifier<bool> {
  @override
  bool build() => true;

  bool get on => state;
  set on(bool value) => state = value;
}

final _onProvider = NotifierProvider<_On, bool>(_On.new);

/// One phone: the app's container over the server and the device storage.
class _App {
  _App(this._tester, this.prefs, int pageSize) {
    server = _Server(now: () => now, pageSize: pageSize);
    start();
  }

  final WidgetTester _tester;
  final Prefs prefs;
  late final _Server server;
  late ProviderContainer container;
  DateTime now = DateTime.utc(2026, 12, 27, 9);

  void start() {
    container = ProviderContainer(
      overrides: [
        prefsProvider.overrideWithValue(prefs),
        chatRepositoryProvider.overrideWithValue(server),
        chatOnProvider.overrideWith((ref) => ref.watch(_onProvider)),
        chatClockProvider.overrideWithValue(() => now),
      ],
    )..listen(chatSyncProvider, (_, _) {});
  }

  /// The app is killed and opened again on the same device.
  void restart() {
    container.dispose();
    start();
  }

  /// Lets everything that needs no real wait finish.
  Future<void> settle() async {
    for (var i = 0; i < 5; i++) {
      await _tester.pump(const Duration(milliseconds: 1));
    }
  }

  Future<void> elapse(Duration d) async {
    now = now.add(d);
    await _tester.pump(d);
    await settle();
  }

  Future<void> setOn({required bool on}) async {
    container.read(_onProvider.notifier).on = on;
    await settle();
  }

  /// What the session does on a sign-out or an account deletion.
  Future<void> clearAccount() async {
    await prefs.clearAccountData();
    container.read(accountDataClearedProvider.notifier).fire();
    await settle();
  }

  ChatOutbox get outbox => container.read(chatOutboxProvider.notifier);
  List<OutboxMessage> get queue => container.read(chatOutboxProvider);
  String? get stored => prefs.getString(ChatOutbox.storageKey);

  /// Queues a text and answers its client message id.
  Future<String> send(String body, {String to = 'c1'}) async {
    outbox.add(to, body: body);
    final id = queue.last.id;
    await settle();
    return id;
  }

  Future<void> openChat([String id = 'c1']) async {
    container.listen(chatProvider(id), (_, _) {});
    await settle();
  }

  ChatController get chat => container.read(chatProvider('c1').notifier);
  ChatState get chatState => stateOf('c1');
  ChatState stateOf(String id) => container.read(chatProvider(id)).requireValue;
  List<String> get shown => [for (final m in chatState.messages) m.id];
  List<String?> get bodies => [for (final m in chatState.messages) m.body];

  Future<void> openList() async {
    container.listen(conversationsProvider(null), (_, _) {});
    await settle();
  }

  List<Conversation> get list => container.read(conversationsProvider(null)).requireValue.items;
  List<String> get rows => [for (final c in list) c.id];
  int unreadOf(String id) => list.firstWhere((c) => c.id == id).unreadCount;
}

/// A test on a fake clock (testWidgets'), with no timer left behind.
void _test(String name, Future<void> Function(_App app) body, {int pageSize = 20}) {
  testWidgets(name, (tester) async {
    SharedPreferences.setMockInitialValues({});
    final app = _App(tester, await Prefs.load(), pageSize);
    try {
      await body(app);
    } finally {
      app.container.dispose();
      await tester.pump(const Duration(milliseconds: 1));
    }
  });
}

void main() {
  group('outbox', () {
    _test('sends one by one, in the order written', (app) async {
      final first = app.server.hold('send');
      await app.send('one');
      await app.send('two');
      await app.send('three', to: 'c2');
      expect(app.server.callsOf('send'), hasLength(1)); // «two» waits for «one»

      final ids = [for (final m in app.queue) m.id];
      first.complete();
      await app.settle();
      expect(app.server.callsOf('send'), ids);
      expect(app.queue, isEmpty);
      expect([for (final m in await app.server.storedInC1()) m.body], ['one', 'two']);
    });

    _test('without a network the message waits, and a reconnect sends it under the same id', (app) async {
      app.server.fail('send', _network);
      final id = await app.send('hi');
      expect(app.queue.single.status, OutboxStatus.queued);

      app.server.reconnect();
      await app.settle();
      expect(app.server.callsOf('send'), [id, id]);
      expect(app.queue, isEmpty);
      expect((await app.server.storedInC1()).single.clientMessageId, id);
    });

    _test('RATE_LIMITED waits for Retry-After', (app) async {
      app.server.fail('send', const ApiError(code: 'RATE_LIMITED', retryAfter: Duration(seconds: 40)));
      final id = await app.send('hi');
      await app.elapse(const Duration(seconds: 39));
      expect(app.server.callsOf('send'), [id]);
      expect(app.queue.single.status, OutboxStatus.queued);

      await app.elapse(const Duration(seconds: 1));
      expect(app.server.callsOf('send'), [id, id]);
      expect(app.queue, isEmpty);
    });

    _test('another message written during Retry-After does not cut the wait short', (app) async {
      app.server.fail('send', const ApiError(code: 'RATE_LIMITED', retryAfter: Duration(seconds: 40)));
      await app.send('one');
      await app.elapse(const Duration(seconds: 5));
      await app.send('two');
      expect(app.server.callsOf('send'), hasLength(1));

      await app.elapse(const Duration(seconds: 35));
      expect([for (final m in await app.server.storedInC1()) m.body], ['one', 'two']);
    });

    _test('a refused message is marked failed and the later ones still go', (app) async {
      app.server.fail('send', _blocked);
      final refused = await app.send('one');
      final next = await app.send('two', to: 'c2');
      expect(app.queue.single.id, refused);
      expect(app.queue.single.status, OutboxStatus.failed);
      expect(app.server.callsOf('send'), [refused, next]);
    });

    _test('a final refusal keeps its reason over a restart; another failure has none', (app) async {
      app.server
        ..fail('send', const ApiError(code: 'FEED_BANNED', message: 'why'))
        ..fail('send', const ApiError(code: 'INTERNAL', message: 'oops'));
      await app.send('one');
      await app.send('two');
      app.restart();
      await app.settle();
      expect(
        [for (final m in app.queue) (m.status, m.refusal?.code, m.refusal?.message)],
        [
          (OutboxStatus.failed, 'FEED_BANNED', 'why'),
          (OutboxStatus.failed, null, null),
        ],
      );
    });

    _test('a refusal re-reads the open chat, which turns read-only', (app) async {
      await app.openChat();
      app.server
        ..connected = false
        ..setReadOnly('c1', ChatReadOnly.blockedMe);
      expect(app.chatState.conversation.canSend, isTrue);

      await app.send('hi');
      expect(app.chatState.conversation.canSend, isFalse);
      expect(app.chatState.conversation.readOnly, ChatReadOnly.blockedMe);
    });

    _test('retry() sends a failed message under the same id', (app) async {
      app.server.fail('send', _blocked);
      final id = await app.send('hi');
      expect(app.outbox.retry(id), isTrue);
      await app.settle();
      expect(app.server.callsOf('send'), [id, id]);
      expect(app.queue, isEmpty);
    });

    _test('a stored message whose answer was lost is sent again without a duplicate', (app) async {
      await app.openChat();
      app.server
        ..connected = false
        ..loseAnswer('send');
      final id = await app.send('hi');
      expect(app.queue.single.id, id);

      app.server.reconnect();
      await app.settle();
      expect(app.queue, isEmpty);
      expect(await app.server.storedInC1(), hasLength(1));
      expect(app.bodies.where((b) => b == 'hi'), hasLength(1));
    });

    _test('chat.message of my own message takes it out of the outbox before the answer', (app) async {
      await app.openChat();
      final answer = app.server.holdAnswer('send');
      await app.send('hi');
      expect(app.queue, isEmpty);
      expect(app.stored, isNull);

      answer.completeError(_network);
      await app.elapse(const Duration(minutes: 1));
      expect(app.server.callsOf('send'), hasLength(1));
      expect(app.bodies.where((b) => b == 'hi'), hasLength(1));
    });

    _test('a message older than an hour that still has no network is marked failed', (app) async {
      app.server.fail('send', _network);
      await app.send('hi');
      app.now = app.now.add(const Duration(minutes: 59));
      app.server
        ..fail('send', _network)
        ..reconnect();
      await app.settle();
      expect(app.queue.single.status, OutboxStatus.queued);

      app.now = app.now.add(const Duration(minutes: 2));
      app.server
        ..fail('send', _network)
        ..reconnect();
      await app.settle();
      expect(app.queue.single.status, OutboxStatus.failed);
    });

    _test('a message found older than an hour after a restart is not sent by itself', (app) async {
      app.server.fail('send', _network);
      await app.send('hi');
      app
        ..now = app.now.add(const Duration(days: 3))
        ..restart();
      await app.settle();
      expect(app.queue.single.status, OutboxStatus.failed);
      expect(app.server.callsOf('send'), hasLength(1)); // the first try only

      app.container.read(chatOutboxProvider.notifier).retry(app.queue.single.id);
      await app.settle();
      expect(app.queue, isEmpty);
    });

    _test('the queue survives a restart and is sent under the same id', (app) async {
      app.server.hold('send'); // killed in the middle of the send
      final id = await app.send('one');
      await app.send('two');

      app.restart();
      await app.settle();
      expect(app.server.callsOf('send').take(2), [id, id]);
      expect([for (final m in await app.server.storedInC1()) m.body], ['one', 'two']);
      expect(app.queue, isEmpty);
      expect(app.stored, isNull);
    });

    _test('signing out empties it, in memory and on the device', (app) async {
      app.server.fail('send', _network);
      await app.send('hi');
      expect(app.stored, isNotNull);

      await app.clearAccount();
      await app.setOn(on: false);
      expect(app.queue, isEmpty);
      expect(app.stored, isNull);

      await app.setOn(on: true); // the next account
      app.server.reconnect();
      await app.elapse(const Duration(minutes: 1));
      expect(app.server.callsOf('send'), hasLength(1));
    });

    for (final (name, error) in [('answered', null), ('without a network', _network), ('refused', _blocked)]) {
      _test('clearing the account during a send leaves nothing when it ends $name', (app) async {
        final sending = app.server.hold('send');
        await app.send('one');
        await app.send('two');
        await app.clearAccount();
        expect(app.queue, isEmpty);

        error == null ? sending.complete() : sending.completeError(error);
        await app.elapse(const Duration(minutes: 1));
        expect(app.queue, isEmpty);
        expect(app.stored, isNull);
        expect(app.server.callsOf('send'), hasLength(1));
      });
    }

    _test("the next account's message goes out after the old account's send fails", (app) async {
      final old = app.server.hold('send');
      await app.send('old');
      await app.clearAccount();
      final id = await app.send('new');
      old.completeError(_network);
      await app.elapse(const Duration(minutes: 1));
      expect(app.server.callsOf('send').last, id);
      expect(app.queue, isEmpty);
    });

    _test('nothing is sent while chat is off', (app) async {
      await app.setOn(on: false);
      final id = await app.send('hi');
      app.server.reconnect();
      await app.elapse(const Duration(minutes: 1));
      expect(app.server.callsOf('send'), isEmpty);

      await app.setOn(on: true);
      expect(app.server.callsOf('send'), [id]);
    });

    _test('retry() of a photo that is gone answers false and drops it', (app) async {
      final dir = Directory.systemTemp.createTempSync('chat');
      addTearDown(() => dir.deleteSync(recursive: true));
      final photo = File('${dir.path}/p.jpg')..writeAsBytesSync([1]);
      app.server.fail('send', _blocked);
      app.outbox.add('c1', photoPath: photo.path);
      await app.settle();
      final failed = app.queue.single;
      expect(failed.status, OutboxStatus.failed);

      photo.deleteSync();
      expect(app.outbox.retry(failed.id), isFalse);
      await app.settle();
      expect(app.queue, isEmpty);
      expect(app.server.callsOf('send'), hasLength(1));
    });
  });

  group('chat', () {
    _test('shows the newest first, ties by id', (app) async {
      final a = app.server.receive('c1', 'a');
      final b = app.server.receive('c1', 'b');
      expect(a.createdAt, b.createdAt);
      await app.openChat();
      expect(app.shown, [b.id, a.id, 'm00003', 'm00002', 'm00001']);
    });

    _test("sorts a late event by the server's time and id, not by arrival", (app) async {
      await app.openChat();
      final a = app.server.receive('c1', 'a', notify: false);
      final b = app.server.receive('c1', 'b', notify: false);
      app.server
        ..emit(ChatMessageArrived(b))
        ..emit(ChatMessageArrived(a));
      await app.settle();
      expect(app.shown.take(2), [b.id, a.id]);
    });

    _test('an event for a message already held does not repeat it', (app) async {
      await app.openChat();
      final m = app.server.receive('c1', 'new');
      await app.settle();
      app.server.emit(ChatMessageArrived(m));
      await app.settle();
      expect(app.shown, [m.id, 'm00003', 'm00002', 'm00001']);
    });

    _test('an event during the first load is not lost', (app) async {
      final load = app.server.holdAnswer('messages');
      await app.openChat();
      app.server.receive('c1', 'during');
      await app.settle();
      load.complete();
      await app.settle();
      expect(app.bodies.first, 'during');
      expect(app.shown, hasLength(4));
    });

    _test('a reconnect reads every missed message, page after page of 50', (app) async {
      await app.openChat();
      app.server.connected = false;
      final missed = [for (var i = 0; i < 120; i++) app.server.receive('c1', 'missed $i').id];
      app.server.reconnect();
      await app.settle();
      expect(app.shown, [...missed.reversed, 'm00003', 'm00002', 'm00001']);
      expect(app.server.callsOf('after'), ['m00003', missed[49], missed[99]]);
    });

    _test('a full last page is followed by one more read', (app) async {
      await app.openChat();
      app.server.connected = false;
      for (var i = 0; i < 50; i++) {
        app.server.receive('c1', 'missed $i');
      }
      app.server.reconnect();
      await app.settle();
      expect(app.server.callsOf('after'), hasLength(2)); // §5.5: until a page is short
      expect(app.shown, hasLength(53));
    });

    _test('a message I send before the gap is read does not hide what I missed', (app) async {
      await app.openChat();
      app.server
        ..connected = false
        ..receive('c1', 'missed');
      await app.send('mine');
      expect(app.bodies.first, 'mine'); // its answer is merged, the gap is not read yet
      expect(app.bodies, isNot(contains('missed')));

      app.server.reconnect();
      await app.settle();
      expect(app.bodies.take(2), ['mine', 'missed']);
      expect(app.shown, hasLength(5));
    });

    _test('a push during a resync that fails half-way does not hide the gap', (app) async {
      await app.openChat();
      app.server.connected = false;
      for (var i = 0; i < 60; i++) {
        app.server.receive('c1', 'missed $i');
      }
      final firstPage = app.server.hold('after');
      final secondPage = app.server.hold('after');
      app.server.reconnect();
      firstPage.complete();
      await app.settle();
      app.server.receive('c1', 'push');
      await app.settle();
      expect(app.bodies.first, 'push'); // shown at once

      secondPage.completeError(_network);
      await app.settle();
      app.server.receive('c1', 'push 2'); // and one before the next attempt
      await app.settle();
      expect(app.shown, hasLength(3 + 50 + 2));

      await app.elapse(const Duration(minutes: 1));
      expect(app.bodies.take(62), ['push 2', 'push', for (var i = 59; i >= 0; i--) 'missed $i']);
      expect(app.shown, hasLength(3 + 60 + 2));
    });

    _test('an empty chat recovers what it missed after a failed read', (app) async {
      final empty = await app.server.open(ChatContextType.listing, 'new');
      await app.openChat(empty.id);
      app.server
        ..connected = false
        ..receive(empty.id, 'missed')
        ..fail('messages', _network)
        ..reconnect();
      await app.settle();
      await app.elapse(const Duration(minutes: 1));
      expect(app.stateOf(empty.id).messages.map((m) => m.body), ['missed']);
    });

    _test('a resync ticks my messages up to counterpartReadUpTo, and no later one', (app) async {
      await app.openChat();
      app.server
        ..connected = false
        ..counterpartReads('c1');
      await app.elapse(const Duration(seconds: 1));
      await app.send('later');
      app.server.reconnect();
      await app.settle();
      final mine = app.chatState.messages.where((m) => m.sentByMe).toList();
      expect([for (final m in mine) m.body == 'later'], [true, false]);
      expect(mine.first.readAt, isNull);
      expect(mine.last.readAt, isNotNull);
    });

    _test('the read ticks still come when the conversation read of a resync fails once', (app) async {
      await app.openChat();
      app.server
        ..connected = false
        ..counterpartReads('c1')
        ..fail('conversation', _network)
        ..reconnect();
      await app.settle();
      await app.elapse(const Duration(minutes: 1));
      expect(app.chatState.messages.last.readAt, isNotNull);
    });

    _test('a send answer that comes after chat.read keeps the tick', (app) async {
      await app.openChat();
      final answer = app.server.holdAnswer('send');
      await app.send('hi');
      app.server.counterpartReads('c1');
      await app.settle();
      expect(app.chatState.messages.first.readAt, isNotNull);

      answer.complete(); // the message as it was stored: unread
      await app.settle();
      expect(app.bodies.first, 'hi');
      expect(app.chatState.messages.first.readAt, isNotNull);
    });

    _test('markSeen is sent once per message', (app) async {
      await app.openChat();
      app.server.connected = false; // no chat.read comes back
      await app.chat.markSeen();
      await app.chat.markSeen();
      expect(app.server.callsOf('read'), ['m00003']);

      app.server.connected = true;
      final next = app.server.receive('c1', 'new');
      await app.settle();
      await app.chat.markSeen();
      expect(app.server.callsOf('read'), ['m00003', next.id]);
    });

    _test('markSeen is sent again after a failure', (app) async {
      await app.openChat();
      app.server.fail('read', _network);
      await app.chat.markSeen();
      await app.chat.markSeen();
      await app.chat.markSeen();
      expect(app.server.callsOf('read'), ['m00003', 'm00003']);
    });

    _test('loadMore adds the older page and stops at the end', pageSize: 2, (app) async {
      await app.openChat();
      expect(app.shown, ['m00003', 'm00002']);
      await app.chat.loadMore();
      expect(app.shown, ['m00003', 'm00002', 'm00001']);
      expect(app.chatState.nextCursor, isNull);

      await app.chat.loadMore();
      expect(app.server.callsOf('messages'), hasLength(2));
    });

    _test('after a failed page only a retry asks again', pageSize: 2, (app) async {
      await app.openChat();
      app.server.fail('messages', _network);
      await app.chat.loadMore();
      expect(app.chatState.moreError, _network);
      expect(app.chatState.loadingMore, isFalse);
      expect(app.shown, ['m00003', 'm00002']);

      await app.chat.loadMore(); // a scroll
      expect(app.server.callsOf('messages'), hasLength(2));

      await app.chat.loadMore(retry: true);
      expect(app.shown, ['m00003', 'm00002', 'm00001']);
      expect(app.chatState.moreError, isNull);
    });

    _test('a message that arrives while an older page loads stays', pageSize: 2, (app) async {
      await app.openChat();
      final page = app.server.holdAnswer('messages');
      final loading = app.chat.loadMore();
      app.server.receive('c1', 'new');
      await app.settle();
      page.complete();
      await loading;
      expect(app.bodies.first, 'new');
      expect(app.shown.skip(1), ['m00003', 'm00002', 'm00001']);
    });

    _test('block and unblock change canSend and readOnly', (app) async {
      await app.openChat();
      int blocks() => app.container.read(chatBlocksChangedProvider);
      expect(blocks(), 0);
      await app.chat.setBlocked(blocked: true);
      expect(blocks(), 1);
      expect(app.chatState.conversation.canSend, isFalse);
      expect(app.chatState.conversation.readOnly, ChatReadOnly.blockedByMe);
      expect(app.chatState.conversation.blockedByMe, isTrue);

      await app.chat.setBlocked(blocked: false);
      expect(blocks(), 2);
      expect(app.chatState.conversation.canSend, isTrue);
      expect(app.chatState.conversation.readOnly, isNull);
    });

    _test('a stale refreshConversation answer finishing after a block does not bring back canSend', (app) async {
      await app.openChat();
      final older = app.server.holdAnswer('conversation');
      final newer = app.server.holdAnswer('conversation');

      unawaited(app.chat.refreshConversation());
      await app.settle();

      app.server.setReadOnly('c1', ChatReadOnly.blockedByMe);
      unawaited(app.chat.refreshConversation());
      await app.settle();

      newer.complete();
      await app.settle();
      expect(app.chatState.conversation.canSend, isFalse);
      expect(app.chatState.conversation.readOnly, ChatReadOnly.blockedByMe);

      older.complete();
      await app.settle();
      expect(app.chatState.conversation.canSend, isFalse);
      expect(app.chatState.conversation.readOnly, ChatReadOnly.blockedByMe);
    });

    _test('a stale resync conversation answer finishing after a block does not bring back canSend', (app) async {
      await app.openChat();
      final resyncConv = app.server.holdAnswer('conversation');
      final blockConv = app.server.holdAnswer('conversation');

      app.server.reconnect();
      await app.settle();

      app.server.setReadOnly('c1', ChatReadOnly.blockedByMe);
      unawaited(app.chat.refreshConversation());
      await app.settle();

      blockConv.complete();
      await app.settle();
      expect(app.chatState.conversation.canSend, isFalse);
      expect(app.chatState.conversation.readOnly, ChatReadOnly.blockedByMe);

      resyncConv.complete();
      await app.settle();
      expect(app.chatState.conversation.canSend, isFalse);
      expect(app.chatState.conversation.readOnly, ChatReadOnly.blockedByMe);
    });
  });

  group('conversations', () {
    _test('a new message moves its row to the top and counts as unread', (app) async {
      await app.openList();
      expect(app.rows, ['c1', 'c2', 'c3', 'c4']);
      app.server.receive('c3', 'new');
      await app.settle();
      expect(app.rows, ['c3', 'c1', 'c2', 'c4']);
      expect(app.unreadOf('c3'), 1);
      expect(app.list.first.lastMessage?.body, 'new');
    });

    _test('a slow answer to an older event does not undo a newer one', (app) async {
      await app.openList();
      final slow = app.server.holdAnswer('conversation');
      app.server.receive('c3', 'one');
      await app.settle();
      app.server.receive('c3', 'two');
      await app.settle();
      slow.complete(); // read before «two»: one unread
      await app.settle();
      expect(app.unreadOf('c3'), 2);
      expect(app.list.first.lastMessage?.body, 'two');
    });

    _test('a message in an unknown conversation adds its row', (app) async {
      await app.openList();
      final c = await app.server.open(ChatContextType.listing, 'new');
      app.server.receive(c.id, 'hello');
      await app.settle();
      expect(app.rows, [c.id, 'c1', 'c2', 'c3', 'c4']);
    });

    _test('a reconnect re-reads page one and keeps the later pages', pageSize: 2, (app) async {
      await app.openList();
      await app.container.read(conversationsProvider(null).notifier).loadMore();
      expect(app.rows, ['c1', 'c2', 'c3', 'c4']);

      app.server
        ..connected = false
        ..receive('c4', 'missed');
      app.server.reconnect();
      await app.settle();
      expect(app.rows, ['c4', 'c1', 'c2', 'c3']);
      expect(app.unreadOf('c4'), 1);
    });

    _test("a request's chats: only its own, also without a message, and a push keeps it so", (app) async {
      final c = await app.server.open(ChatContextType.buyRequest, 'r9');
      app.container.listen(conversationsProvider('r9'), (_, _) {});
      await app.settle();
      List<Conversation> rows() => app.container.read(conversationsProvider('r9')).requireValue.items;
      expect([for (final c in rows()) c.id], [c.id]);
      expect(rows().single.lastMessage, isNull);

      app.server
        ..receive('c1', 'about something else')
        ..receive(c.id, 'about the request');
      await app.settle();
      expect([for (final c in rows()) c.id], [c.id]);
      expect(rows().single.lastMessage?.body, 'about the request');
    });

    _test('a conversation without messages never shows', (app) async {
      final c = await app.server.open(ChatContextType.listing, 'new');
      await app.openList();
      app.server.emit(ChatConversationChanged(c.id)); // e.g. a block from its empty chat
      await app.settle();
      app.server.reconnect();
      await app.settle();
      expect(app.rows, ['c1', 'c2', 'c3', 'c4']);
    });
  });

  group('unread badge', () {
    Future<int Function()> badge(_App app) async {
      app.container.listen(chatUnreadProvider, (_, _) {});
      await app.settle();
      return () => app.container.read(chatUnreadProvider);
    }

    _test('follows new messages and reads', (app) async {
      final unread = await badge(app);
      expect(unread(), 2);
      app.server.receive('c2', 'new');
      await app.settle();
      expect(unread(), 3);

      await app.openChat();
      await app.chat.markSeen();
      await app.settle();
      expect(unread(), 1);
    });

    _test('is read again after a reconnect', (app) async {
      final unread = await badge(app);
      app.server
        ..connected = false
        ..receive('c2', 'missed')
        ..reconnect();
      await app.settle();
      expect(unread(), 3);
    });

    _test('is 0 with chat off', (app) async {
      final unread = await badge(app);
      await app.setOn(on: false);
      expect(unread(), 0);
      app.server.receive('c2', 'new');
      await app.settle();
      expect(unread(), 0);
    });
  });

  group('reconnect order', () {
    _test('runs unread and list, then open chat catch-up, then outbox even across retry timer', (app) async {
      app.container.listen(chatUnreadProvider, (_, _) {});
      await app.openList();
      await app.openChat();

      app.server
        ..connected = false
        ..fail('send', _network);
      final id = await app.send('queued');
      expect(app.queue.single.status, OutboxStatus.queued);

      app.server.calls.clear();
      final unreadHold = app.server.hold('unread');
      final listHold = app.server.hold('conversations');
      final afterHold = app.server.hold('after');
      final convHold = app.server.hold('conversation');

      app.server.reconnect();
      await app.settle();
      // Step 1: unread & conversations started; open chat & outbox must wait.
      expect(app.server.callsOf('unread'), hasLength(1));
      expect(app.server.callsOf('conversations'), hasLength(1));
      expect(app.server.callsOf('after'), isEmpty);
      expect(app.server.callsOf('send'), isEmpty);

      unreadHold.complete();
      listHold.complete();
      await app.settle();
      // Step 2: open chat catch-up started; outbox must still wait, even if 15s timer fires.
      expect(app.server.callsOf('after'), hasLength(1));
      expect(app.server.callsOf('send'), isEmpty);

      await app.elapse(ChatOutbox.retryEvery);
      expect(app.server.callsOf('send'), isEmpty);

      afterHold.complete();
      await app.settle();
      expect(app.server.callsOf('conversation'), hasLength(1));
      expect(app.server.callsOf('send'), isEmpty);

      convHold.complete();
      await app.settle();
      // Step 3: outbox flushes with the stored clientMessageId.
      expect(app.server.callsOf('send'), [id]);
      expect(app.queue, isEmpty);
    });

    _test('outbox still flushes when catch-up fails or no chat is open', (app) async {
      await app.openChat();
      app.server
        ..connected = false
        ..fail('send', _network);
      final id = await app.send('hi');

      app.server
        ..fail('after', _network)
        ..reconnect();
      await app.settle();
      expect(app.server.callsOf('send'), [id, id]);
      expect(app.queue, isEmpty);
    });
  });
}
