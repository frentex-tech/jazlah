import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_post_screens.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/order_fakes.dart';
import '../../helpers/pump_screen.dart';

/// A picked file that isn't on disk: the screens show their brand ground. A decoded photo rasterises slightly
/// differently on arm64 and amd64, so the goldens draw none (like home's).
const _photo = '/nowhere/picked.jpg';

/// Lets the missing file's real read fail, so the brand ground shows (never a frame still waiting for it).
Future<void> _fileFailed(WidgetTester t) async {
  await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 200)));
  await t.pumpAndSettle();
}

void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    testWidgets(
      'story capture with a photo ($lang)',
      // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
      skip: !Platform.isLinux,
      (t) async {
        await pumpOrderScreen(
          t,
          const StoryCaptureScreen(orderId: 'o-1'),
          status: OrderStatus.delivered,
          flags: const {Feature.vendorStories},
          locale: lang,
          overrides: [
            storiesRepositoryProvider.overrideWithValue(MockStoriesRepository()),
            storyPickerProvider.overrideWithValue((_) async => (path: _photo, isVideo: false, length: null, bytes: 1)),
          ],
        );
        await t.tap(find.bySemanticsLabel(lang == 'ar' ? 'التقط صورة' : 'Take a photo'));
        await t.pumpAndSettle();
        await t.tap(find.text(lang == 'ar' ? 'ذُبح اليوم' : 'Slaughtered today'));
        await t.pumpAndSettle();
        await _fileFailed(t);
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/story_capture_$lang.png'));
      },
    );

    testWidgets(
      'story sent for review with its points ($lang)',
      skip: !Platform.isLinux,
      (t) async {
        await t.pumpScreen(
          const StoryPostedScreen(posted: (path: _photo, isVideo: false, published: false, points: 50)),
          prefs: {'locale': lang},
        );
        await t.pumpAndSettle();
        await _fileFailed(t);
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/story_sent_$lang.png'));
      },
    );
  }
}
