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

/// A bundled photo as the picked file (a real file: the screens read it from disk).
const _photo = 'assets/images/steaks-dark.jpg';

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
        await t.runAsync(() => precacheImage(FileImage(File(_photo)), t.element(find.byType(StoryCaptureScreen))));
        await t.pumpAndSettle();
        await t.tap(find.text(lang == 'ar' ? 'ذُبح اليوم' : 'Slaughtered today'));
        await t.pumpAndSettle();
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
        await t.runAsync(() => precacheImage(FileImage(File(_photo)), t.element(find.byType(StoryPostedScreen))));
        await t.pumpAndSettle();
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/story_sent_$lang.png'));
      },
    );
  }
}
