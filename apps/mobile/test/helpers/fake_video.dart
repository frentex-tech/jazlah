import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:video_player_platform_interface/video_player_platform_interface.dart';

/// A video player with no platform: every video is [length] long and 9:16, and the calls are recorded.
class FakeVideoPlayer extends VideoPlayerPlatform {
  FakeVideoPlayer({this.length = const Duration(seconds: 12), this.failing = const {}});

  final Duration length;

  /// URLs whose file fails to load.
  final Set<String> failing;

  final created = <String>[];
  final calls = <String>[];
  final _events = <int, StreamController<VideoEvent>>{};

  @override
  Future<void> init() async {}

  @override
  Future<int?> createWithOptions(VideoCreationOptions options) async {
    final id = created.length;
    final url = options.dataSource.uri ?? '';
    created.add(url);
    final events = _events[id] = StreamController<VideoEvent>();
    scheduleMicrotask(() {
      if (failing.contains(url)) {
        events.addError(PlatformException(code: 'VideoError', message: 'no file'));
      } else {
        events.add(VideoEvent(eventType: VideoEventType.initialized, duration: length, size: const Size(9, 16)));
      }
    });
    return id;
  }

  @override
  Stream<VideoEvent> videoEventsFor(int playerId) => _events[playerId]!.stream;

  @override
  Future<void> play(int playerId) async => calls.add('play $playerId');

  @override
  Future<void> pause(int playerId) async => calls.add('pause $playerId');

  @override
  Future<void> dispose(int playerId) async => calls.add('dispose $playerId');

  @override
  Future<void> setLooping(int playerId, bool looping) async {}

  @override
  Future<void> setVolume(int playerId, double volume) async {}

  @override
  Future<void> seekTo(int playerId, Duration position) async {}

  @override
  Future<void> setPlaybackSpeed(int playerId, double speed) async {}

  @override
  Future<Duration> getPosition(int playerId) async => Duration.zero;

  @override
  Future<void> setMixWithOthers(bool mixWithOthers) async {}

  @override
  Widget buildViewWithOptions(VideoViewOptions options) => const SizedBox.expand();
}

/// Installs a [FakeVideoPlayer] for the test and puts the real one back after.
FakeVideoPlayer installFakeVideo({Duration length = const Duration(seconds: 12), Set<String> failing = const {}}) {
  final old = VideoPlayerPlatform.instance;
  final fake = FakeVideoPlayer(length: length, failing: failing);
  VideoPlayerPlatform.instance = fake;
  addTearDown(() => VideoPlayerPlatform.instance = old);
  return fake;
}
