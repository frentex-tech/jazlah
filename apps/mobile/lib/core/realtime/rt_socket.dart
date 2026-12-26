import 'dart:async';

import 'package:jazlah/core/storage/token_storage.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

/// One server push: the event `name` and its payload. A null `name` is a (re)connect: whatever happened during
/// the gap is not replayed, so every listener re-reads what it shows.
typedef RtEvent = ({String? name, Object? data});

/// The app's one socket.io client on the API's `/rt` namespace for the whole signed-in session, its room decided by
/// the verified token on the server. The access token is read from the keychain on every (re)connect (a token
/// refreshed by an HTTP call reconnects with the fresh one) and never travels outside the handshake header.
///
/// Two failure kinds are told apart: a transport drop is left to socket.io's own reconnection, while the server
/// refusing the token (it expired) never reconnects by itself: the keychain is re-read at once and the fresh token
/// reconnects. When it still holds the refused one, an authenticated read makes the API client refresh it, since a
/// chat may sit open with no other call; failing that, it is retried on a bounded schedule while [live] stays false.
///
/// [pause] closes it while the app is in the background: the server sends a chat push only to a user with no open
/// socket (chat.md §10). [resume] connects again, which is a reconnect for the listeners.
class RtSocket {
  RtSocket(this._base, this._tokens, {this._renew}) {
    unawaited(_start());
  }

  final String _base;
  final Future<AuthTokens?> Function() _tokens;

  /// Any authenticated read: it refreshes an expired token on its way.
  final Future<void> Function()? _renew;
  final StreamController<RtEvent> _events = StreamController<RtEvent>.broadcast();

  static const _retryEvery = Duration(seconds: 15);

  io.Socket? _socket;
  Timer? _retry;
  String? _usedToken;
  bool _disposed = false;
  bool _paused = false;
  bool _live = false;

  /// Whether live delivery works right now.
  bool get live => _live;

  /// Whether [dispose] ended this socket: the session's provider is gone with it.
  bool get isDisposed => _disposed;

  Stream<RtEvent> get events => _events.stream;

  bool get _stopped => _disposed || _paused;

  Future<void> _start() async {
    final tokens = await _tokens();
    if (_stopped || tokens == null) return; // no session: nothing to connect to
    _connect(tokens.accessToken);
  }

  void _connect(String token) {
    _socket?.dispose(); // never two connections, whichever path asked for this one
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
          // The server's refusal is a map; anything else is the transport (no network).
          ..onConnectError((e) => unawaited(_refused(byServer: e is Map)))
          ..onAny((name, [data]) => _add((name: name, data: data)));
    _socket = socket;
    socket.connect();
  }

  void _add(RtEvent e) {
    if (!_stopped && !_events.isClosed) _events.add(e);
  }

  void _onConnect(Object? _) {
    _retry?.cancel();
    _live = true;
    // Every connect, the first one included (it covers the gap between a screen's own read and this socket
    // coming up), tells every listener to re-read.
    _add((name: null, data: null));
  }

  void _onDisconnect(Object? reason) {
    _live = false;
    // The server ended the handshake (a token it refuses): socket.io will not
    // reconnect on its own after this, so the keychain decides what happens next.
    if (reason.toString() != 'io server disconnect') return; // a transport drop: its own reconnection
    unawaited(_refused(byServer: true));
  }

  /// A refused handshake: reconnect at once with the fresh token, or retry the same one on a bounded schedule.
  Future<void> _refused({required bool byServer}) async {
    if (_stopped) return;
    _live = false;
    final socket = _socket;
    var tokens = await _tokens();
    if (byServer && tokens != null && tokens.accessToken == _usedToken) {
      try {
        await _renew?.call();
      } on Object {
        // Offline or refused: the schedule below tries again.
      }
      tokens = await _tokens();
    }
    // A pause and resume meanwhile has already made its own connection.
    if (_stopped || tokens == null || !identical(socket, _socket)) return;
    if (tokens.accessToken != _usedToken) {
      _connect(tokens.accessToken);
      return;
    }
    _retry?.cancel();
    _retry = Timer(_retryEvery, () => unawaited(_start()));
  }

  void _close() {
    _live = false;
    _retry?.cancel();
    _socket?.dispose();
    _socket = null;
  }

  /// The app went to the background.
  void pause() {
    if (_stopped) return;
    _paused = true;
    _close();
  }

  /// The app came back.
  void resume() {
    if (_disposed || !_paused) return;
    _paused = false;
    unawaited(_start());
  }

  /// Sign-out, account switch or session end: the connection and its listeners end
  /// with the provider that owns this socket.
  void dispose() {
    _disposed = true;
    _close();
    unawaited(_events.close());
  }
}
