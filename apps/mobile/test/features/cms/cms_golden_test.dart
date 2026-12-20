import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cms/data/cms_repository.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_popup.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/features/cms/presentation/content_page_screen.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

const _popup = CmsPopup(
  id: 'p1',
  title: LocalizedText('توصيل مجاني لأول طلب', 'Free delivery on your first order'),
  body: LocalizedText('اطلب اليوم ووصلك لباب البيت بدون رسوم توصيل.', 'Order today, delivered free to your door.'),
  frequency: PopupFrequency.once,
  link: (kind: CmsLinkKind.category, id: 'c-sheep', url: null),
);

void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
    testWidgets('pop-up ($lang)', skip: !Platform.isLinux, (t) async {
      await t.pumpScreen(const Scaffold(body: SizedBox.expand()), prefs: {'locale': lang});
      unawaited(showCmsPopup(t.element(find.byType(Scaffold)), _popup, onOpen: (_) {}));
      await t.pumpAndSettle();
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/cms_popup_$lang.png'));
    });

    testWidgets('FAQ page ($lang)', skip: !Platform.isLinux, (t) async {
      await t.pumpScreen(
        const ContentPageScreen(slug: PageSlug.faq),
        overrides: [cmsRepositoryProvider.overrideWithValue(MockCmsRepository(delay: Duration.zero))],
        flags: const {Feature.content},
        prefs: {'locale': lang},
      );
      await t.pumpAndSettle();
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/cms_faq_$lang.png'));
    });
  }
}
