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
/// and every (re)connect pushes `null` (re-read everything you show), because whatever
/// happened during the gap is otherwise lost. Two failure kinds are told apart:
/// a transport drop is left to socket.io's own reconnection, while the server ending
/// the handshake (a token that expired) never reconnects by itself — the keychain is
/// re-read at once and the fresh token reconnects, or the same token is retried on a
/// bounded schedule while [live] stays false, so the screens poll as the fallback.
class OrderSocket implements OrderRealtime {
  OrderSocket(this._base, this._tokens) {
    unawaited(_start());
  }

  final String _base;
  final Future<AuthTokens?> Function() _tokens;
  final StreamController<String?> _events = StreamController<String?>.broadcast();

  static const _retryEvery = Duration(seconds: 15);

  io.Socket? _socket;
  Timer? _retry;
  String? _usedToken;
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
            io.OptionBuilder().enableForceNew().disableAutoConnect().setTransports(['websocket']).setExtraHeaders({
              'Authorization': 'Bearer $token',
            }).build(),
          )
          ..onConnect(_onConnect)
          ..onDisconnect(_onDisconnect)
          ..onConnectError((_) => unawaited(_refused()))
          ..on('order.updated', _onUpdated);
    _socket = socket;
    socket.connect();
  }

  void _onConnect(Object? _) {
    _retry?.cancel();
    _live = true;
    // Every connect — the first one included, which covers the gap between the
    // screen's own read and this socket coming up — tells every listener to re-read.
    if (!_events.isClosed) _events.add(null);
  }

  void _onUpdated(Object? data) {
    if (data case final Map<String, Object?> payload) {
      final id = payload['orderId'];
      if (id is String && !_events.isClosed) _events.add(id);
    }
  }

  void _onDisconnect(Object? reason) {
    _live = false;
    // The server ended the handshake (a token it refuses): socket.io will not
    // reconnect on its own after this, so the keychain decides what happens next.
    if (reason.toString() != 'io server disconnect') return; // a transport drop: its own reconnection
    unawaited(_refused());
  }

  /// A refused handshake: reconnect at once with the fresh token, or retry the same
  /// one on a bounded schedule (the refresh may not have happened yet).
  Future<void> _refused() async {
    if (_disposed) return;
    _live = false;
    final tokens = await _tokens();
    if (_disposed || tokens == null) return;
    if (tokens.accessToken != _usedToken) {
      _socket?.dispose();
      _connect(tokens.accessToken);
      return;
    }
    _retry?.cancel();
    _retry = Timer(_retryEvery, () {
      _socket?.dispose();
      unawaited(_start());
    });
  }

  /// Sign-out, account switch or session end: the connection and its listeners end
  /// with the provider that owns this socket.
  void dispose() {
    _disposed = true;
    _live = false;
    _retry?.cancel();
    _socket?.dispose();
    unawaited(_events.close());
  }
}
