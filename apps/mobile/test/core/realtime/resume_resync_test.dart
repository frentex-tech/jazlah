import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/app.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/realtime/rt_socket_provider.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/fakes.dart';

/// Background and return, through the real JazlahApp: its lifecycle listener, the session's socket on a real local
/// WebSocket server, and the screens on the real order repository (only HTTP is fake).

/// Enough of Engine.IO 4 / Socket.IO 5 for the real client, as in rt_socket_test.dart.
class _Server {
  _Server(this._http) {
    _http.listen((request) async {
      connections++;
      final ws = await WebSocketTransformer.upgrade(request);
      ws.add('0{"sid":"s","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}');
      open.add(ws);
      ws.listen((m) async {
        if (m is! String || !m.startsWith('40/rt')) return;
        await handshake?.future;
        ws.add('40/rt,{"sid":"n"}');
      }, onDone: () => open.remove(ws));
    });
  }

  final HttpServer _http;
  final open = <WebSocket>[];
  int connections = 0;

  /// Set to keep the next connection from completing until it is completed.
  Completer<void>? handshake;

  String get url => 'http://127.0.0.1:${_http.port}';

  void emit(String name, Object data) {
    for (final ws in open) {
      ws.add('42/rt,${jsonEncode([name, data])}');
    }
  }

  Future<void> close() => _http.close(force: true);
}

class _Env extends Env {
  const _Env(this.apiBaseUrl) : super(Flavor.dev);

  @override
  final String apiBaseUrl;
}

/// `o1` on the server.
class _Orders {
  String status = 'confirmed';

  late final http = FakeHttp(
    (r) => switch (r.path) {
      '/v1/customer/orders/o1' => _order,
      '/v1/customer/orders' => {
        'items': [
          {..._order, 'imageUrl': null, 'itemCount': 1, 'itemNames': <Object>[]},
        ],
        'nextCursor': null,
      },
      '/v1/customer/conversations/c1' => conversationJson('c1'),
      '/v1/customer/conversations/c1/messages' => _chatPage(r.queryParameters['after'] as String?),
      '/v1/customer/conversations/c1/read' => conversationJson('c1'),
      '/v1/customer/chat/unread' => {'conversations': 0, 'messages': 0},
      _ => null,
    },
  );

  /// c1's messages on the server, oldest first.
  final List<Map<String, Object?>> chat = [
    chatMessageJson('m1', body: 'before', createdAt: '2026-12-27T07:01:00.000Z'),
  ];

  Map<String, Object?> _chatPage(String? after) => {
    'items': after == null ? chat.reversed.toList() : chat.skip(chat.indexWhere((m) => m['id'] == after) + 1).toList(),
    'nextCursor': null,
  };

  Map<String, Object?> get _order => orderJson('o1', status: status, paymentStatus: 'captured', paymentId: 'pay1');

  int get reads => http.requests.where((r) => r.path.startsWith('/v1/customer/orders')).length;
}

class _App {
  _App(this.t, this.server, this.container, this.orders);

  final WidgetTester t;
  final _Server server;
  final ProviderContainer container;
  final _Orders orders;

  bool get live => container.read(rtSocketProvider)?.live ?? false;

  /// One turn of the real network, then of the app's fake clock.
  Future<void> turn() async {
    await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 5)));
    await t.pump(const Duration(milliseconds: 1));
  }

  Future<void> until(String what, bool Function() ok) async {
    for (var i = 0; i < 400; i++) {
      if (ok()) return;
      await turn();
    }
    fail('timed out waiting for: $what');
  }

  /// Long enough for anything that is going to happen; far less than the screens' 30 s poll.
  Future<void> settle() async {
    for (var i = 0; i < 40; i++) {
      await turn();
    }
  }

  void life(List<AppLifecycleState> states) => states.forEach(t.binding.handleAppLifecycleStateChanged);

  void background() => life(const [AppLifecycleState.inactive, AppLifecycleState.hidden, AppLifecycleState.paused]);

  void foreground() => life(const [AppLifecycleState.hidden, AppLifecycleState.inactive, AppLifecycleState.resumed]);
}

void _test(
  String name,
  Widget screen,
  Future<void> Function(_App app) body, {
  bool signedIn = true,
  bool chat = false,
}) {
  testWidgets(name, (t) async {
    SharedPreferences.setMockInitialValues({'locale': 'ar', 'onboardingSeen': true});
    final prefs = await Prefs.load();
    final server = (await t.runAsync(() async => _Server(await HttpServer.bind(InternetAddress.loopbackIPv4, 0))))!;
    addTearDown(server.close);
    t.view
      ..physicalSize = const Size(390, 844)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    final tokens = MemoryTokens(signedIn ? const AuthTokens(accessToken: 'a', refreshToken: 'r') : null);
    final orders = _Orders();
    final container = ProviderContainer(
      overrides: [
        envProvider.overrideWithValue(_Env(server.url)),
        prefsProvider.overrideWithValue(prefs),
        tokenStorageProvider.overrideWithValue(tokens),
        authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
        apiAdapterProvider.overrideWithValue(orders.http),
        featureFlagsProvider.overrideWith((_) async => {if (chat) Feature.chat}),
        routerProvider.overrideWithValue(
          GoRouter(
            routes: [GoRoute(path: '/', builder: (_, _) => screen)],
          ),
        ),
      ],
    );
    addTearDown(container.dispose);
    await t.pumpWidget(UncontrolledProviderScope(container: container, child: const JazlahApp()));
    final app = _App(t, server, container, orders);
    await app.until(
      'the session',
      () => container.read(sessionProvider) == (signedIn ? SessionStatus.signedIn : SessionStatus.signedOut),
    );
    await body(app);
    // Inside the body, which must leave no timer behind: dart:io waits up to 5 s for the other side of a close.
    await t.pumpWidget(const SizedBox());
    container.dispose();
    await app.until('the socket to close', () => server.open.isEmpty);
    await t.pump(const Duration(seconds: 5));
  });
}

bool _shows(String text) => find.text(text).evaluate().isNotEmpty;

/// The order's status badge; the timeline names later steps too.
bool _badge(String status) => find.widgetWithText(JBadge, status).evaluate().isNotEmpty;

const _confirmed = 'مؤكد';
const _preparing = 'قيد التجهيز';
const _onTheWay = 'في الطريق';
const _delivered = 'تم التسليم';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  // The test binding answers every HttpClient with a 400; the socket here talks to a real local server.
  final overrides = HttpOverrides.current;
  setUpAll(() => HttpOverrides.global = null);
  tearDownAll(() => HttpOverrides.global = overrides);

  group("the app's lifecycle and the socket", () {
    _test('inactive and hidden keep it open, paused closes it, resumed opens one again', const OrdersScreen(), (
      app,
    ) async {
      final server = app.server;
      await app.until('the first connection', () => app.live);

      // A call banner or the app switcher: no reconnect either way.
      app.life(const [AppLifecycleState.inactive]);
      await app.settle();
      expect(app.live, isTrue);
      app.life(const [AppLifecycleState.resumed]);
      await app.settle();
      expect((app.live, server.open.length, server.connections), (true, 1, 1));

      app.life(const [AppLifecycleState.inactive, AppLifecycleState.hidden]);
      await app.settle();
      expect((app.live, server.open.length), (true, 1));

      app.life(const [AppLifecycleState.paused]);
      expect(app.live, isFalse);
      await app.until('the server to see it closed', () => server.open.isEmpty);
      await app.settle();
      expect(server.connections, 1); // and it stays closed

      app.foreground();
      await app.until('the reconnection', () => app.live);
      await app.settle();
      expect((server.open.length, server.connections), (1, 2));
    });

    _test('signed out: nothing connects, in the background or on return', const OrdersScreen(), signedIn: false, (
      app,
    ) async {
      app
        ..background()
        ..foreground();
      await app.settle();
      expect(app.container.read(rtSocketProvider), isNull);

      // Again, now that the provider exists and holds no socket.
      app
        ..background()
        ..foreground();
      await app.settle();
      expect(app.server.connections, 0);
    });

    _test('a socket first needed in the background waits for the return', const SizedBox(), (app) async {
      app.background();
      app.container.read(rtSocketProvider);
      await app.settle();
      expect(app.server.connections, 0);

      app.foreground();
      await app.until('the connection', () => app.live);
      expect(app.server.connections, 1);
    });

    _test('signed in with nothing listening: the lifecycle opens no socket', const SizedBox(), (app) async {
      app
        ..background()
        ..foreground();
      await app.settle();
      // The replacement the deprecation names, `provider.exist`, is not in riverpod 3.5.
      // ignore: deprecated_member_use
      expect(app.container.exists(rtSocketProvider), isFalse);
      expect(app.server.connections, 0);
    });

    _test('signed out while in the background: the return does not reconnect', const OrdersScreen(), (app) async {
      await app.until('the first connection', () => app.live);
      app.background();
      await app.until('the server to see it closed', () => app.server.open.isEmpty);
      await app.container.read(sessionProvider.notifier).signOut();
      app.foreground();
      await app.settle();
      expect(app.server.connections, 1);
    });
  });

  group('the orders after a return', () {
    for (final (name, screen) in const [
      ('the open order', OrderDetailScreen(id: 'o1')),
      ('the orders list', OrdersScreen()),
    ]) {
      _test('$name reads again on return, and once more when the socket is back', screen, (app) async {
        final (server, orders) = (app.server, app.orders);
        await app.until('the first status, live', () => app.live && _badge(_confirmed));
        await app.settle();

        app.background();
        await app.until('the server to see it closed', () => server.open.isEmpty);
        final reads = orders.reads;
        orders.status = 'preparing';
        server.emit('order.updated', {'orderId': 'o1'}); // reaches nobody
        await app.settle();
        expect(orders.reads, reads);
        expect(_badge(_preparing), isFalse);

        // The return, with the reconnection held half-way: the screen's own read shows what it missed.
        final handshake = server.handshake = Completer<void>();
        app.foreground();
        await app.until('the status changed in the background', () => _badge(_preparing));
        await app.until('the new connection', () => server.open.length == 1);
        await app.settle();
        expect(app.live, isFalse);

        // Changed after that read and before the socket is back: no event will ever say so.
        orders.status = 'out_for_delivery';
        await app.settle();
        expect(_badge(_onTheWay), isFalse);

        handshake.complete();
        await app.until('the resync after the reconnection', () => _badge(_onTheWay));
        expect(app.live, isTrue);

        // The live updates go on over the new connection.
        await app.settle();
        expect(_badge(_delivered), isFalse);
        orders.status = 'delivered';
        server.emit('order.updated', {'orderId': 'o1'});
        await app.until('the live update', () => _badge(_delivered));
      });
    }
  });

  group('the open chat after a return', () {
    _test(
      'shows the messages it missed after the reconnection, each once',
      const ChatScreen(id: 'c1'),
      chat: true,
      (app) async {
        final chat = app.orders.chat;
        List<String> ids() => [for (final m in app.container.read(chatProvider('c1')).requireValue.messages) m.id];
        await app.until('the chat', () => _shows('before') && app.live);

        app.background();
        await app.until('the server to see it closed', () => app.server.open.isEmpty);
        chat
          ..add(chatMessageJson('m2', body: 'missed one', createdAt: '2026-12-27T07:02:00.000Z'))
          ..add(chatMessageJson('m3', body: 'missed two', createdAt: '2026-12-27T07:03:00.000Z'));
        final handshake = app.server.handshake = Completer<void>();
        app.foreground();
        await app.until('the new connection', () => app.server.open.length == 1);
        await app.settle();
        expect(_shows('missed one'), isFalse); // only the reconnection says something was missed

        handshake.complete();
        await app.until('the missed messages', () => _shows('missed one') && _shows('missed two'));
        app.server.emit('chat.message', {'conversationId': 'c1', 'message': chat.last}); // pushed as well
        await app.settle();
        expect(ids(), ['m3', 'm2', 'm1']);

        // The live messages go on over the new connection.
        app.server.emit('chat.message', {
          'conversationId': 'c1',
          'message': chatMessageJson('m4', body: 'live', createdAt: '2026-12-27T07:04:00.000Z'),
        });
        await app.until('the live message', () => _shows('live'));
        expect(ids(), ['m4', 'm3', 'm2', 'm1']);
      },
    );

    _test('chat off: a signed-in app opens no socket for it', const SizedBox(), (app) async {
      await app.settle();
      expect(app.server.connections, 0);
    });

    _test(
      'chat on: the socket opens with the app, for the badge and the unsent messages',
      const SizedBox(),
      chat: true,
      (
        app,
      ) async {
        await app.until('the socket', () => app.live);
        expect(app.server.connections, 1);
      },
    );
  });
}
