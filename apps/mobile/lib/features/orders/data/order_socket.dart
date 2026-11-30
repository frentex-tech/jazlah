import 'dart:async';

import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/features/orders/data/orders_repository.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

/// The real [OrderRealtime] (ORD-API-3): one socket.io client on the API's `/rt`
/// namespace for the whole signed-in session, its room decided by the verified token
/// on the server. The access token is read from the keychain on every (re)connect —
/// a token refreshed by an HTTP call reconnects with the fresh one — and never travels
/// outside the handshake header.
///
/// The stream is hints, never order data: `order.updated` arrives as the order's id,
/// and a reconnect pushes `null` (re-read everything you show), because whatever
/// happened during the gap is otherwise lost. A dropped connection is left to
/// socket.io's own reconnection; [live] tells the screens when they must fall back to
/// their bounded polling instead.
class OrderSocket implements OrderRealtime {
  OrderSocket({required String base, required Future<AuthTokens?> Function() tokens}) : _base = base, _tokens = tokens {
    unawaited(_start());
  }

  final String _base;
  final Future<AuthTokens?> Function() _tokens;
  final StreamController<String?> _events = StreamController<String?>.broadcast();

  io.Socket? _socket;
  String? _usedToken;
  bool _everConnected = false;
  bool _disposed = false;
  bool _live = false;

  @override
  bool get live => _live;

  /// Whether [dispose] ended this socket: the session's provider is gone with it.
  bool get isDisposed => _disposed;

  @override
  Stream<String?> orderUpdated() => _events.stream;

  Future<void> _start() async {
    final tokens = await _tokens();
    if (_disposed || tokens == null) return; // no session: nothing to connect to
    _connect(tokens.accessToken);
  }

  void _connect(String token) {
    _usedToken = token;
    final socket =
        io.io(
            '$_base/rt',
            io.OptionBuilder().setTransports(['websocket']).setExtraHeaders({'Authorization': 'Bearer $token'}).build(),
          )
          ..onConnect(_onConnect)
          ..onDisconnect((_) => _live = false)
          ..onConnectError((_) => unawaited(_reconnectWithFreshToken()))
          ..on('order.updated', _onUpdated);
    _socket = socket;
  }

  void _onConnect() {
    final reconnecting = _everConnected;
    _everConnected = true;
    _live = true;
    // A REconnect may have missed events: every listener re-reads its orders.
    if (reconnecting && !_events.isClosed) _events.add(null);
  }

  void _onUpdated(Object? data) {
    if (data case final Map<String, Object?> payload when payload['orderId'] is String) {
      if (!_events.isClosed) _events.add(payload['orderId'] as String);
    }
  }

  /// The token may have been refreshed while the connection was down: reconnect with
  /// the fresh one; otherwise socket.io's own retry schedule is left to work.
  Future<void> _reconnectWithFreshToken() async {
    if (_disposed) return;
    _live = false;
    final tokens = await _tokens();
    if (_disposed || tokens == null || tokens.accessToken == _usedToken) return;
    _socket?.dispose();
    _connect(tokens.accessToken);
  }

  /// Sign-out, account switch or session end: the connection and its listeners end
  /// with the provider that owns this socket.
  void dispose() {
    _disposed = true;
    _live = false;
    _socket?.dispose();
    unawaited(_events.close());
  }
}
