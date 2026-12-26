import 'dart:io';

import 'package:dio/dio.dart';
import 'package:jazla_api/jazla_api.dart';

/// A customer upload (`/v1/customer/media/uploads`): request a ticket, POST the file to the storage, confirm it.
/// Remembers local file → media id, so a retry sends the same file without uploading it twice.
class MediaUploader {
  MediaUploader(JazlaApi api, this.purpose)
    : _media = api.getCustomerMediaApi(),
      // The storage gets the file with its signed fields only: no API token goes there.
      _storage = Dio()..httpClientAdapter = api.dio.httpClientAdapter;

  final RequestCustomerUploadDtoPurposeEnum purpose;
  final CustomerMediaApi _media;
  final Dio _storage;
  final Map<String, String> _uploaded = {};

  Future<String> upload(String path) async {
    if (_uploaded[path] case final id?) return id;
    final name = path.split('/').last;
    final type = await _imageType(path) ?? mediaContentType(name);
    final ticket = (await _media.customerRequestMediaUpload(
      requestCustomerUploadDto: RequestCustomerUploadDto(contentType: type, fileName: name, purpose: purpose),
    )).data!;
    await _storage.post<void>(
      ticket.url,
      data: FormData.fromMap({
        ...ticket.fields,
        // S3 reads every field before the file, so the file goes last.
        'file': await MultipartFile.fromFile(path, filename: name, contentType: DioMediaType.parse(type)),
      }),
    );
    await _media.customerConfirmMediaUpload(id: ticket.mediaId);
    return _uploaded[path] = ticket.mediaId;
  }
}

/// JPEG, PNG or WebP by the file's first bytes, else null. The name can lie: Android's picker writes JPEG and keeps the
/// photo's `.heic` or `.webp`, and the API refuses a file that isn't what the ticket said.
Future<String?> _imageType(String path) async {
  final b = await File(path).openRead(0, 12).expand((c) => c).toList();
  bool has(int at, List<int> magic) =>
      b.length >= at + magic.length && [for (var i = 0; i < magic.length; i++) i].every((i) => b[at + i] == magic[i]);
  if (has(0, const [0xFF, 0xD8, 0xFF])) return 'image/jpeg';
  if (has(0, const [0x89, 0x50, 0x4E, 0x47])) return 'image/png';
  if (has(0, 'RIFF'.codeUnits) && has(8, 'WEBP'.codeUnits)) return 'image/webp';
  return null;
}

/// The upload's content type from the file name; JPEG when unknown (the camera's).
String mediaContentType(String name) => switch (name.split('.').last.toLowerCase()) {
  'png' => 'image/png',
  'webp' => 'image/webp',
  'heic' || 'heif' => 'image/heic',
  'mp4' => 'video/mp4',
  'mov' => 'video/quicktime',
  _ => 'image/jpeg',
};
