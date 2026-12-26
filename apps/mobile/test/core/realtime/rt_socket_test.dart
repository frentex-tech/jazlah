import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/realtime/rt_socket.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/features/orders/data/order_socket.dart';

/// A minimal Engine.IO 4 / Socket.IO 5 server: enough of the protocol for the real client to connect and get events.
class _Server {
  _Server(this._http) {
    _http.listen((request) async {
      tokens.add(request.headers.value('authorization'));
      final ws = await WebSocketTransformer.upgrade(request);
      ws.add('0{"sid":"s","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}');
      open.add(ws);
      ws.listen((m) {
        if (m is! String || !m.startsWith('40/rt')) return;
        final refused = expired.any((t) => request.headers.value('authorization') == 'Bearer $t');
        ws.add(refused ? '44/rt,{"message":"the access token could not be verified"}' : '40/rt,{"sid":"n"}');
      }, onDone: () => open.remove(ws));
    });
  }

  final HttpServer _http;
  final open = <WebSocket>[];
  final tokens = <String?>[];

  /// The tokens refused at the handshake, as the API refuses an expired one.
  final expired = <String>{};

  static Future<_Server> start() async => _Server(await HttpServer.bind(InternetAddress.loopbackIPv4, 0));

  String get url => 'http://127.0.0.1:${_http.port}';

  void emit(String name, Object data) {
    for (final ws in open) {
      ws.add('42/rt,${jsonEncode([name, data])}');
    }
  }

  Future<void> close() => _http.close(force: true);
}

Future<void> _until(bool Function() ok) async {
  final end = DateTime.now().add(const Duration(seconds: 5));
  while (!ok()) {
    if (DateTime.now().isAfter(end)) fail('timed out');
    await Future<void>.delayed(const Duration(milliseconds: 10));
  }
}

void main() {
  test('pause closes the connection, resume reconnects with the current token and tells every listener', () async {
    final server = await _Server.start();
    var token = 'one';
    final socket = RtSocket(server.url, () async => AuthTokens(accessToken: token, refreshToken: 'r'));
    final events = <RtEvent>[];
    final orders = <String?>[];
    final a = socket.events.listen(events.add);
    final b = OrderSocket(socket).orderUpdated().listen(orders.add);
    addTearDown(() async {
      await a.cancel();
      await b.cancel();
      socket.dispose();
      await server.close();
    });

    await _until(() => socket.live);
    server
      ..emit('order.updated', {'orderId': 'o-1'})
      ..emit('chat.read', {'conversationId': 'c-1'});
    await _until(() => events.length == 3);
    expect([for (final e in events) e.name], [null, 'order.updated', 'chat.read']);
    expect(orders, [null, 'o-1']); // the orders see their own events only

    socket.pause();
    expect(socket.live, isFalse);
    await _until(() => server.open.isEmpty); // no socket in the background: the server sends the push

    token = 'two';
    socket.resume();
    await _until(() => socket.live);
    expect(server.open, hasLength(1));
    expect(server.tokens, ['Bearer one', 'Bearer two']);
    expect(orders, [null, 'o-1', null]); // a reconnect: the orders screens re-read
  });

  test('a token that expires with no other call in the app is renewed at once', () async {
    final server = await _Server.start();
    var token = 'old';
    var renewals = 0;
    final socket = RtSocket(
      server.url,
      () async => AuthTokens(accessToken: token, refreshToken: 'r'),
      renew: () async {
        renewals++;
        token = 'new';
      },
    );
    addTearDown(() async {
      socket.dispose();
      await server.close();
    });
    await _until(() => socket.live);

    // The server's expiry timer: the namespace ends, and the old token is refused from now on.
    server.expired.add('old');
    for (final ws in [...server.open]) {
      ws.add('41/rt,');
    }
    await _until(() => server.tokens.length == 2 && socket.live);
    expect(server.tokens, ['Bearer old', 'Bearer new']);
    expect(renewals, 1);
  });

  test(
    'a token already expired at the handshake is renewed too, and a failed renewal is not repeated at once',
    () async {
      final server = await _Server.start();
      server.expired.add('old');
      var token = 'old';
      var renewals = 0;
      var online = false;
      final socket = RtSocket(
        server.url,
        () async => AuthTokens(accessToken: token, refreshToken: 'r'),
        renew: () async {
          renewals++;
          if (!online) throw const SocketException('offline');
          token = 'new';
        },
      );
      addTearDown(() async {
        socket.dispose();
        await server.close();
      });
      await _until(() => renewals == 1);
      await Future<void>.delayed(const Duration(milliseconds: 300));
      expect((renewals, server.tokens.length, socket.live), (1, 1, false));

      online = true;
      socket
        ..pause()
        ..resume();
      await _until(() => socket.live);
      expect(server.tokens.last, 'Bearer new');
    },
  );

  test('a paused socket stays closed, and a disposed one never comes back', () async {
    final server = await _Server.start();
    final gate = Completer<AuthTokens?>();
    final socket = RtSocket(server.url, () => gate.future)..pause(); // paused while the token is still being read
    gate.complete(const AuthTokens(accessToken: 't', refreshToken: 'r'));
    await Future<void>.delayed(const Duration(milliseconds: 100));
    expect(server.tokens, isEmpty);

    socket
      ..dispose()
      ..resume();
    await Future<void>.delayed(const Duration(milliseconds: 100));
    expect(server.tokens, isEmpty);
    await server.close();
  });
}
