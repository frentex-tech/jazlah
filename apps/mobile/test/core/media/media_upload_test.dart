import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/media/media_upload.dart';

import '../../helpers/fake_api.dart';

/// The type on the ticket and on the file sent to the storage, for a file of [bytes] called [name].
Future<(Object?, String)> _uploadedAs(String name, List<int> bytes) async {
  final dir = Directory.systemTemp.createTempSync('upload');
  addTearDown(() => dir.deleteSync(recursive: true));
  final file = File('${dir.path}/$name')..writeAsBytesSync(bytes);
  final http = FakeHttp(
    (r) => switch (r.path) {
      _ when r.uri.host == 'storage.test' => const HttpAnswer(204, ''),
      '/v1/customer/media/uploads' => const HttpAnswer(201, {
        'mediaId': 'm1',
        'url': 'https://storage.test/private',
        'fields': {'key': 'k'},
        'expiresAt': '2026-12-27T10:00:00Z',
        'confirmBy': '2026-12-27T11:00:00Z',
      }),
      '/v1/customer/media/m1/confirm' => {
        'id': 'm1',
        'purpose': 'complaint.photo',
        'visibility': 'private',
        'status': 'confirmed',
        'sizeBytes': bytes.length,
        'contentType': 'image/jpeg',
        'originalFileName': name,
        'confirmedAt': '2026-12-27T09:01:00Z',
      },
      _ => null,
    },
  );
  await MediaUploader(apiFor(http), RequestCustomerUploadDtoPurposeEnum.complaintPeriodPhoto).upload(file.path);
  final ticket = jsonBody(http.to('/v1/customer/media/uploads').single);
  final form = http.requests.singleWhere((r) => r.uri.host == 'storage.test').data as FormData;
  return (ticket['contentType'], form.files.single.value.contentType.toString());
}

void main() {
  final jpeg = [0xFF, 0xD8, 0xFF, 0xE0, ...List.filled(12, 0)];
  final png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, ...List.filled(8, 0)];
  final webp = [...'RIFF'.codeUnits, 1, 2, 3, 4, ...'WEBPVP8 '.codeUnits];
  final heic = [0, 0, 0, 24, ...'ftypheic'.codeUnits, 0, 0, 0, 0];

  for (final (what, name, bytes, type) in [
    ("JPEG under a .heic name (Android's picker)", 'scaled_1.heic', jpeg, 'image/jpeg'),
    ("JPEG under a .webp name (Android's picker)", 'scaled_1.webp', jpeg, 'image/jpeg'),
    ('PNG under a .jpg name', '1.jpg', png, 'image/png'),
    ('WebP under a .jpg name', '1.jpg', webp, 'image/webp'),
    ('PNG', '1.png', png, 'image/png'),
    ('WebP', '1.webp', webp, 'image/webp'),
    ('a real HEIC, by its name', 'IMG_1.HEIC', heic, 'image/heic'),
    ('a video, by its name', 'clip.mp4', [0, 0, 0, 24, ...'ftypisom'.codeUnits], 'video/mp4'),
    ('a file shorter than any signature, by its name', '1.png', [1], 'image/png'),
  ]) {
    test('$what: $type on the ticket and on the file', () async {
      expect(await _uploadedAs(name, bytes), (type, type));
    });
  }
}
