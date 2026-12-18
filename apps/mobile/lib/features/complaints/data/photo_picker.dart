import 'package:image_picker/image_picker.dart';

/// Picks complaint photos: one from the camera, or up to [max] from the gallery. Compressed on the device
/// (1600 px, quality 75). The system asks for the camera or photos permission here, on the tap, never at start.
typedef PickPhotos = Future<List<String>> Function({required bool camera, required int max});

Future<List<String>> pickPhotos({required bool camera, required int max}) async {
  final picker = ImagePicker();
  if (camera) {
    final f = await picker.pickImage(source: ImageSource.camera, maxWidth: 1600, imageQuality: 75);
    return [?f?.path];
  }
  if (max <= 0) return const [];
  final files = max == 1
      ? [?await picker.pickImage(source: ImageSource.gallery, maxWidth: 1600, imageQuality: 75)]
      : await picker.pickMultiImage(maxWidth: 1600, imageQuality: 75, limit: max);
  return [for (final f in files.take(max)) f.path];
}
