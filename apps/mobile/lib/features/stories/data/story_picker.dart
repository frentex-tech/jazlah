import 'dart:io';

import 'package:image_picker/image_picker.dart';
import 'package:video_player/video_player.dart';

/// Where a story's media comes from: the system camera (a photo or a video) or the gallery (either).
enum StorySource { photo, video, gallery }

/// A picked file: a video carries its `length` (read on the device), so [refuseStory] can refuse one over 30 s.
typedef PickedStory = ({String path, bool isVideo, Duration? length, int bytes});

typedef PickStory = Future<PickedStory?> Function(StorySource source);

/// The longest story video (the camera stops there; a longer gallery video is refused, never trimmed).
const maxStoryVideo = Duration(seconds: 30);

/// `stories.media`'s size limit: 30 MiB.
const int maxStoryBytes = 30 * 1024 * 1024;

/// The video files the API takes (`video/mp4`, `video/quicktime`); any other video is refused.
const storyVideoTypes = {'mp4', 'mov'};

const Set<String> _videoTypes = {...storyVideoTypes, 'm4v', '3gp', 'webm', 'mkv', 'avi'};

String _ext(String path) => path.split('.').last.toLowerCase();

/// The system asks for the camera or photos permission here, on the tap, never at start. Photos are compressed on
/// the device (1600 px, quality 80); null when the customer backs out.
Future<PickedStory?> pickStory(StorySource source) async {
  final picker = ImagePicker();
  final f = switch (source) {
    StorySource.photo => await picker.pickImage(source: ImageSource.camera, maxWidth: 1600, imageQuality: 80),
    StorySource.video => await picker.pickVideo(source: ImageSource.camera, maxDuration: maxStoryVideo),
    StorySource.gallery => await picker.pickMedia(maxWidth: 1600, imageQuality: 80),
  };
  if (f == null) return null;
  final video = source == StorySource.video || _videoTypes.contains(_ext(f.path));
  Duration? length;
  if (video && storyVideoTypes.contains(_ext(f.path))) {
    final c = VideoPlayerController.file(File(f.path));
    try {
      await c.initialize();
      length = c.value.duration;
    } finally {
      await c.dispose();
    }
  }
  return (path: f.path, isVideo: video, length: length, bytes: await f.length());
}

/// Why a picked file can't be a story, or null when it can.
enum StoryRefusal { videoTooLong, videoType, tooBig }

StoryRefusal? refuseStory(PickedStory p) {
  if (p.bytes > maxStoryBytes) return StoryRefusal.tooBig;
  if (!p.isVideo) return null;
  if (!storyVideoTypes.contains(_ext(p.path))) return StoryRefusal.videoType;
  // A tenth of a second over is still the camera's 30 s.
  if ((p.length ?? Duration.zero) > maxStoryVideo + const Duration(milliseconds: 100)) return StoryRefusal.videoTooLong;
  return null;
}
